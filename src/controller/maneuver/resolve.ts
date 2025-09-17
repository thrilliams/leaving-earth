import {
	doesSpacecraftExist,
	getComponent,
	getComponentDefinition,
	getManeuver,
	getManeuverDuration,
	getSpacecraftMass,
	modifyManeuverDifficultyAndDuration,
} from "../../model/getters";
import type {
	AgencyID,
	Component,
	ManeuverID,
	Model,
	SpacecraftID,
} from "../../model";
import { getChoice } from "../choice";
import { destroyComponent } from "../component";
import type { Logger } from "../logging";
import { drawOutcome } from "../outcome";
import { destroySpacecraft } from "../spacecraft";
import type { Coroutine } from "../coroutine";
import { resolveManeuverHazards } from "./hazards";

export function* resolveManeuver(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	maneuverID: ManeuverID,
	profileIndex: number,
	durationModifier: number
): Coroutine {
	// get maneuver information
	const maneuver = getManeuver(model, maneuverID);
	const profile = maneuver.profiles[profileIndex];

	// calculate effective difficulty and duration from duration modifer
	const { difficulty, duration } = modifyManeuverDifficultyAndDuration(
		getManeuverDuration(model, maneuverID, profileIndex),
		profile.difficulty,
		durationModifier
	);

	// predefine spacecraft mass so that it isn't recalculated while maneuvering
	const initialMass = getSpacecraftMass(model, spacecraftID);
	const targetThrust = difficulty * initialMass;

	// prompt user to select rockets to fire until meeting thrust threshold
	let generatedThrust = 0;
	while (generatedThrust < targetThrust) {
		// TODO: check whether rockets can be selected before prompting user to choose

		// prompt user to select a rocket to fire
		const { componentID } = yield* getChoice(model, {
			type: "fire_rocket",
			agencyID,
			spacecraftID,
			maneuverID,
			profileIndex,
			durationModifier,
			generatedThrust,
			targetThrust,
		});

		// if no rocket was selected, abort maneuver
		if (componentID === undefined)
			return logger("before")`${["spacecraft", spacecraftID]} aborted ${[
				"maneuver",
				maneuverID,
				profileIndex,
			]}`;

		// otherwise, attempt to fire rocket
		const component = getComponent(model, componentID);
		const definition = getComponentDefinition(model, component.type);

		// variant behavior based on whether or not the fired rocket is an ion thruster
		if (definition.type === "rocket") {
			const outcome = yield* drawOutcome(
				model,
				logger,
				agencyID,
				definition.advancementID,
				true,
				spacecraftID,
				undefined,
				componentID
			);

			if (outcome === "success") {
				generatedThrust += definition.thrust;
				destroyComponent(model, logger, componentID);
				logger("before")`${["component", componentID]} produced ${[
					"number",
					definition.thrust,
				]} thrust and was discarded`;
			} else if (outcome === "minor_failure") {
				component.damaged = true;
				logger("before")`${[
					"component",
					componentID,
				]} failed to produce thrust and was damaged`;
			} else {
				destroySpacecraft(model, logger, spacecraftID);
				// when destroying the spacecraft, also halt maneuver execution
				return logger("before")`${[
					"component",
					componentID,
				]} exploded and destroyed ${["spacecraft", spacecraftID]}`;
			}
		} else if (definition.type === "ion_thruster") {
			const outcome = yield* drawOutcome(
				model,
				logger,
				agencyID,
				definition.advancementID,
				true,
				spacecraftID,
				undefined,
				componentID
			);

			(component as Component<"ion_thruster">).firedThisYear = true;

			if (outcome === "success") {
				generatedThrust += definition.thrustPerYear * duration;
				logger("before")`${["component", componentID]} produced ${[
					"number",
					definition.thrustPerYear * duration,
				]} thrust and cannot be fired again this year`;
			} else {
				component.damaged = true;
				logger("before")`${[
					"component",
					componentID,
				]} failed to produce thrust and was damaged`;
			}
		}
	}

	if (!doesSpacecraftExist(model, spacecraftID)) {
		return logger("before")`${[
			"spacecraft",
			spacecraftID,
		]} no longer exists to complete ${[
			"maneuver",
			maneuverID,
			profileIndex,
		]}`;
	}

	// sufficient thrust has now been generated; proceed to maneuver hazards
	yield* resolveManeuverHazards(
		model,
		logger,
		agencyID,
		spacecraftID,
		maneuverID,
		profileIndex,
		durationModifier,
		0
	);
}
