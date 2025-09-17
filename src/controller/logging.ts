import type {
	AdvancementID,
	AgencyID,
	ComponentID,
	LocationID,
	ManeuverID,
	MissionID,
	Outcome,
	SpacecraftID,
} from "../model";

export type LogObjectContext =
	// literals
	| ["number", number]
	| ["string", string]
	// game references
	| ["agency", AgencyID]
	| ["spacecraft", SpacecraftID]
	| ["component", ComponentID]
	| ["location", LocationID]
	| ["outcome", Outcome]
	| ["advancement", AdvancementID]
	// also requires profile index
	| ["maneuver", ManeuverID, number]
	| ["mission", MissionID];

export interface LogObject {
	stateID: string;
	stringParts: string[];
	context: LogObjectContext[];
}

export type Logger = (
	type: "before" | "after"
) => (
	stringParts: TemplateStringsArray,
	...context: LogObjectContext[]
) => void;
