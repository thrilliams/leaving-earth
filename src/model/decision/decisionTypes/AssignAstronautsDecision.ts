import type { SpacecraftID } from "../../../model";
import type { BaseDecision } from "../Decision";

export interface AssignAstronautsDecision extends BaseDecision {
	type: "assign_astronauts";
	spacecraftID: SpacecraftID;
}
