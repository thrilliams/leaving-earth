import {
	doesSpacecraftHaveAstronaut,
	getComponent,
	getComponentDefinition,
	getSpacecraft,
} from "../../model/getters";
import type {
	AgencyID,
	CapsuleAssignment,
	ComponentID,
	Model,
	SpacecraftID,
} from "../../model";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { getChoice } from "../choice";
import { destroyComponent } from "../component";
import { drawOutcome } from "../outcome";

function destroyCapsuleAndKillAstronauts(
	model: Model,
	logger: Logger,
	componentID: ComponentID,
	capsuleAssignments: CapsuleAssignment[]
) {
	logger("before")`${[
		"component",
		componentID,
	]} was destroyed during reentry`;

	// destroy capsule
	destroyComponent(model, logger, componentID);

	// find assigned astronauts
	const capsuleAssignment = capsuleAssignments.find(
		({ capsuleID }) => capsuleID === componentID
	);
	if (capsuleAssignment === undefined) return;

	// kill them
	for (const astronautID of capsuleAssignment.astronautIDs)
		destroyComponent(model, logger, astronautID);
}

export function* resolveReEntry(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID
): Coroutine {
	const spacecraft = getSpacecraft(model, spacecraftID);

	// if spacecraft contains astronauts, assign them to capsules
	const capsuleAssignments: CapsuleAssignment[] = doesSpacecraftHaveAstronaut(
		model,
		spacecraftID
	)
		? (yield* getChoice(model, {
				type: "assign_astronauts",
				spacecraftID,
				agencyID,
		  })).capsuleAssignments
		: [];

	// iterate over every component in the spacecraft
	for (const componentID of spacecraft.componentIDs) {
		const component = getComponent(model, componentID);

		// reentry only affects capsules
		const definition = getComponentDefinition(model, component.type);
		if (definition.type !== "capsule") continue;

		if (definition.heatShields) {
			const outcome = yield* drawOutcome(
				model,
				logger,
				agencyID,
				"re_entry",
				true,
				spacecraftID,
				undefined,
				componentID
			);

			if (outcome === "minor_failure") {
				// on minor failure, capsule is damaged and astronauts are safe
				component.damaged = true;
				logger("before")`${[
					"component",
					componentID,
				]} was damaged during reentry`;
			} else if (outcome === "major_failure") {
				// on major failure, capsure is destroyed and astronauts are killed
				destroyCapsuleAndKillAstronauts(
					model,
					logger,
					componentID,
					capsuleAssignments
				);
			}
		} else {
			// capsules without heat shielding are destroyed on reentry
			destroyCapsuleAndKillAstronauts(
				model,
				logger,
				componentID,
				capsuleAssignments
			);
		}
	}
}
