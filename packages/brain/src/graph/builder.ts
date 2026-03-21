import { END, MemorySaver, START, StateGraph } from "@langchain/langgraph";

import type { BrainState } from "@browser-brain/shared";

import { createExecuteSkillNode } from "./nodes/execute_skill";
import { finalizeNode } from "./nodes/finalize";
import { intakeNode } from "./nodes/intake";
import { interruptForHumanNode } from "./nodes/interrupt_for_human";
import { createPlanNode } from "./nodes/plan";
import { createRetryOrReplanNode } from "./nodes/retry_or_replan";
import { createSelectNextStepNode } from "./nodes/select_next_step";
import { createVerifyStepNode } from "./nodes/verify_step";
import type { BrainRuntime } from "./runtime";
import { BrainGraphAnnotation, mergeState } from "./state";

function spanNameForNode(name: string): string {
  return name === "intake" ? "task_intake" : name;
}

function createCheckpointedNode<NodeResult extends Partial<BrainState>>(
  name: string,
  runtime: BrainRuntime,
  node: (state: BrainState) => Promise<NodeResult>,
) {
  return async (state: BrainState): Promise<NodeResult> => {
    const span = await runtime.tracer.startSpan(name, {
      taskId: state.taskId,
      runId: state.runId,
      stepId: state.currentStep?.stepId,
      nodeName: name,
      skillName: state.currentSkill ?? undefined,
      promptVersion: runtime.config.langfuse.promptVersion,
    });

    try {
      const patch = await node(state);
      await runtime.checkpointStore.save(mergeState(state, patch));
      await span.end({ success: true });
      return patch;
    } catch (error) {
      const patch = {
        status: "failed",
        error: {
          code: `${name.toUpperCase()}_ERROR`,
          message: (error as Error).message,
        },
        resumeNode: "finalize",
      } satisfies Partial<BrainState>;
      await runtime.checkpointStore.save(mergeState(state, patch));
      await span.end({ success: false, error: (error as Error).message });
      return patch as NodeResult;
    }
  };
}

function createNodeSpan(
  name: string,
  runtime: BrainRuntime,
  node: (state: BrainState) => Promise<Partial<BrainState>>,
) {
  return createCheckpointedNode(spanNameForNode(name), runtime, node);
}

export function createBrainGraph(runtime: BrainRuntime) {
  const graph = new StateGraph(BrainGraphAnnotation)
    .addNode("intake", createNodeSpan("intake", runtime, intakeNode))
    .addNode("plan", createNodeSpan("plan", runtime, createPlanNode(runtime)))
    .addNode("select_next_step", createNodeSpan("select_next_step", runtime, createSelectNextStepNode(runtime)))
    .addNode("execute_skill", createNodeSpan("execute_skill", runtime, createExecuteSkillNode(runtime)))
    .addNode("verify_step", createNodeSpan("verify_step", runtime, createVerifyStepNode(runtime)))
    .addNode("retry_or_replan", createNodeSpan("retry_or_replan", runtime, createRetryOrReplanNode(runtime)))
    .addNode("interrupt_for_human", createNodeSpan("interrupt_for_human", runtime, interruptForHumanNode))
    .addNode("finalize", createNodeSpan("finalize", runtime, finalizeNode))
    .addConditionalEdges(START, (state: BrainState) => state.resumeNode ?? "intake")
    .addEdge("intake", "plan")
    .addEdge("plan", "select_next_step")
    .addConditionalEdges("select_next_step", (state: BrainState) => {
      if (!state.currentStep) {
        return "finalize";
      }
      if (state.needsHumanApproval) {
        return "interrupt_for_human";
      }
      return "execute_skill";
    })
    .addEdge("execute_skill", "verify_step")
    .addConditionalEdges("verify_step", (state: BrainState) => {
      if (state.verificationResult?.passed) {
        return state.currentStepIndex >= state.stepQueue.length ? "finalize" : "select_next_step";
      }
      if (state.needsHumanApproval) {
        return "interrupt_for_human";
      }
      return "retry_or_replan";
    })
    .addConditionalEdges("retry_or_replan", (state: BrainState) => {
      if (state.status === "failed") {
        return "finalize";
      }
      if (state.verificationResult?.shouldReplan) {
        return "plan";
      }
      return "execute_skill";
    })
    .addEdge("interrupt_for_human", "finalize")
    .addEdge("finalize", END);

  return graph.compile({
    checkpointer: new MemorySaver(),
  });
}
