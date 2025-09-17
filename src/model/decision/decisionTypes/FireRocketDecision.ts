import type { AgencyID, ManeuverID, SpacecraftID } from "../../../model";
import type { BaseDecision } from "../Decision";

export interface FireRocketDecision extends BaseDecision {
	type: "fire_rocket";
	agencyID: AgencyID;
	spacecraftID: SpacecraftID;
	maneuverID: ManeuverID;
	profileIndex: number;
	durationModifier: number;
	generatedThrust: number;
	targetThrust: number;
}
