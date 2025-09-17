import { z } from "zod";
import type { AgencyID } from "../../model";
import type { AssignAstronautsDecision } from "./decisionTypes/AssignAstronautsDecision";
import type { CooperateDecision } from "./decisionTypes/CooperateDecision";
import type { DamageComponentDecision } from "./decisionTypes/DamageComponentDecision";
import type { DiscardOutcomeDecision } from "./decisionTypes/DiscardOutcomeDecision";
import type { EncounterLandingDecision } from "./decisionTypes/EncounterLandingDecision";
import type { FireRocketDecision } from "./decisionTypes/FireRocketDecision";
import type { LifeSupportDecision } from "./decisionTypes/LifeSupportDecision";
import type { RevealLocationDecision } from "./decisionTypes/RevealLocationDecision";
import type { TakeActionDecision } from "./decisionTypes/TakeActionDecision";
import type { TurnInAlienSampleDecision } from "./decisionTypes/TurnInAlienSampleDecision";
import type { TurnInValuableSampleDecision } from "./decisionTypes/TurnInValuableSampleDecision";

export const DecisionType = z.enum([
	"take_action",
	"discard_outcome",
	"fire_rocket",
	// when encountering i.e. suborbital flight hazard
	"reveal_location",
	"encounter_landing",
	// when failing i.e. rendezvous or landing
	"damage_component",
	// before i.e. radiation or reentry
	"assign_astronauts",
	// for receiving agency of cooperation action
	"cooperate",
	// after life support outcomes drawn
	"life_support",
	// during start-of-year checks
	"turn_in_valuable_sample",
	"turn_in_alien_sample",
]);

export type DecisionType = z.infer<typeof DecisionType>;

export interface BaseDecision {
	type: DecisionType;
	agencyID: AgencyID;
}

export type Decision =
	| TakeActionDecision
	| DiscardOutcomeDecision
	| FireRocketDecision
	| RevealLocationDecision
	| EncounterLandingDecision
	| DamageComponentDecision
	| AssignAstronautsDecision
	| CooperateDecision
	| LifeSupportDecision
	| TurnInValuableSampleDecision
	| TurnInAlienSampleDecision;

export interface DecisionReturnTypeMap {
	continue_maneuver: boolean;
}
