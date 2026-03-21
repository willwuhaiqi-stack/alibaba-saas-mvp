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
export class SkillRegistry {
    skills = new Map();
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
    get(skillName) {
        const skill = this.skills.get(skillName);
        if (!skill) {
            throw new Error(`Unknown skill: ${skillName}`);
        }
        return skill;
    }
    async execute(skillName, input, dependencies) {
        const skill = this.get(skillName);
        const parsedInput = skill.inputSchema.parse(input);
        return skill.execute(parsedInput, dependencies);
    }
}
//# sourceMappingURL=registry.js.map