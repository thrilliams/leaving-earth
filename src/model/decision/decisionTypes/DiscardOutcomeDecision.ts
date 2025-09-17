import type {
	AdvancementID,
	ComponentID,
	Outcome,
	SpacecraftID,
} from "../../../model";
import type { BaseDecision } from "../Decision";

export interface DiscardOutcomeDecision extends BaseDecision {
	type: "discard_outcome";
	outcome: Outcome;
	advancementID: AdvancementID;

	// contextual, not actually necessary in logic
	componentID?: ComponentID;
	spacecraftID?: SpacecraftID;
	secondSpacecraftID?: SpacecraftID;
}
