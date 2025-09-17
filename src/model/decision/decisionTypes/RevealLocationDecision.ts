import type {
	ComponentID,
	LocationHazard,
	LocationID,
	SpacecraftID,
} from "../../../model";
import type { BaseDecision } from "../Decision";

export interface RevealLocationDecision extends BaseDecision {
	type: "reveal_location";
	spacecraftID: SpacecraftID;
	locationID: LocationID;
	componentID?: ComponentID;
	// not functional, for providing context
	locationHazard: LocationHazard;
}
