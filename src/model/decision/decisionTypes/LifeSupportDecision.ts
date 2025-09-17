import type { SpacecraftID } from "../../../model";
import type { BaseDecision } from "../Decision";

export interface LifeSupportDecision extends BaseDecision {
	type: "life_support";
	spacecraftID: SpacecraftID;
	capacity: number;
}
