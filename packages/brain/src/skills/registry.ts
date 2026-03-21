import type { LiteLLMRouter } from "@browser-brain/model-gateway";
import type { BrowserWorker } from "@browser-brain/browser-worker";
import type { ActionResult, BrainConfig, BrainState, SkillName, Tracer } from "@browser-brain/shared";

import { clickActionSkill } from "./browser/click_action";
import { fillFormSkill } from "./browser/fill_form";
import { openPageSkill } from "./browser/open_page";
import { observePageSkill } from "./browser/observe_page";
import { readFormSkill } from "./browser/read_form";
import { readTableSkill } from "./browser/read_table";
import { searchKeywordSkill } from "./browser/search_keyword";
import { submitAndWaitSkill } from "./browser/submit_and_wait";
import { summarizeFindingsSkill } from "./browser/summarize_findings";
import { verifyStatusSkill } from "./browser/verify_status";
import type { SkillDefinition } from "./base";

export class SkillRegistry {
  private readonly skills = new Map<SkillName, SkillDefinition>();

  constructor() {
    [
      openPageSkill,
      observePageSkill,
      readTableSkill,
      readFormSkill,
      searchKeywordSkill,
      clickActionSkill,
      fillFormSkill,
      submitAndWaitSkill,
      verifyStatusSkill,
      summarizeFindingsSkill,
    ].forEach((skill) => {
      this.skills.set(skill.skillName, skill);
    });
  }

  get(skillName: SkillName): SkillDefinition {
    const skill = this.skills.get(skillName);
    if (!skill) {
      throw new Error(`Unknown skill: ${skillName}`);
    }
    return skill;
  }

  async execute(
    skillName: SkillName,
    input: Record<string, unknown>,
    dependencies: {
      config: BrainConfig;
      state: BrainState;
      worker: BrowserWorker;
      gateway: LiteLLMRouter;
      tracer: Tracer;
    },
  ): Promise<ActionResult> {
    const skill = this.get(skillName);
    const parsedInput = skill.inputSchema.parse(input) as Record<string, unknown>;
    return skill.execute(parsedInput, dependencies);
  }
}
