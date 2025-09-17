import type { Draft } from "immer";
import type { AgencyID, MissionID, Model, SpacecraftID } from "../model";
import {
	doesSpacecraftHaveWorkingProbeOrCapsule,
	getAgency,
	getAvailableMissions,
	getComponent,
	getComponentDefinition,
	getLocation,
	getMission,
	getSpacecraft,
	getSpacecraftOwner,
	isComponentOfType,
	isSpacecraftInLocation,
} from "../model/getters";
import { destroyComponent } from "./component";
import type { Logger } from "./logging";

export function completeMission(
	model: Draft<Model>,
	logger: Logger,
	agencyID: AgencyID,
	missionID: MissionID
) {
	const mission = getMission(model, missionID);
	model.missions = model.missions.filter(({ id }) => id !== missionID);

	const agency = getAgency(model, agencyID);
	agency.missions.push(mission);

	for (const otherAgency of model.agencies) {
		if (otherAgency.id === agencyID) continue;

		otherAgency.passedThisYear = false;
		otherAgency.funds += 10;
	}

	logger("after")`${["agency", agencyID]} completed ${[
		"mission",
		missionID,
	]}`;

	if (model.agencies.length > 1)
		logger("after")`each other agency was awarded $10`;
}

export function completeLocationMissions(
	model: Draft<Model>,
	logger: Logger,
	spacecraftID: SpacecraftID
) {
	const spacecraft = getSpacecraft(model, spacecraftID);

	const agency = getSpacecraftOwner(model, spacecraftID);
	for (const mission of getAvailableMissions(model)) {
		if (
			mission.type === "lander" &&
			isSpacecraftInLocation(model, spacecraftID, mission.locationID)
		) {
			if (doesSpacecraftHaveWorkingProbeOrCapsule(model, spacecraftID))
				completeMission(model, logger, agency.id, mission.id);
		}

		if (
			mission.type === "manned_mission" &&
			spacecraft.locationID === "earth"
		) {
			for (const astronautID of spacecraft.componentIDs) {
				const astronaut = getComponent(model, astronautID);
				if (!isComponentOfType(model, astronaut, "astronaut")) continue;

				let visistedMissionLocation = false;
				for (const locationID of astronaut.visitedLocations || []) {
					if (locationID === mission.locationID)
						visistedMissionLocation = true;

					if (locationID !== "earth" && mission.locationID === null)
						visistedMissionLocation = true;
				}

				if (!visistedMissionLocation) continue;

				completeMission(model, logger, agency.id, mission.id);
				break;
			}
		}

		if (
			mission.type === "sample_return" &&
			spacecraft.locationID === "earth"
		) {
			for (const sampleID of spacecraft.componentIDs) {
				const sample = getComponent(model, sampleID);
				const definition = getComponentDefinition(model, sample.type);
				if (definition.type !== "sample") continue;

				if (definition.locationID !== mission.locationID) continue;

				completeMission(model, logger, agency.id, mission.id);
				destroyComponent(model, logger, sampleID);
				break;
			}
		}

		if (
			mission.type === "extraterrestrial_life" &&
			spacecraft.locationID === "earth"
		) {
			for (const sampleID of spacecraft.componentIDs) {
				const sample = getComponent(model, sampleID);
				const definition = getComponentDefinition(model, sample.type);
				if (definition.type !== "sample") continue;

				const sampleLocation = getLocation(
					model,
					definition.locationID
				);

				if (!sampleLocation.explorable) continue;
				if (!sampleLocation.revealed) continue;

				const lifeHazard = sampleLocation.hazard?.effects.find(
					({ type }) => type === "life"
				);
				if (lifeHazard === undefined) continue;

				completeMission(model, logger, agency.id, mission.id);
				break;
			}
		}
	}
}
