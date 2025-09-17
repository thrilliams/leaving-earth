import {
	doesSpacecraftHaveAstronaut,
	getComponent,
	getLocation,
	getSpacecraft,
	isComponentOfType,
} from "../../model/getters";
import type { AgencyID, LocationID, Model, SpacecraftID } from "../../model";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { getChoice } from "../choice";
import { destroyComponent } from "../component";
import { revealLocation } from "../location";
import { destroySpacecraft } from "../spacecraft";
import { encounterAstronautRadiation } from "./location/astronautRadiation";
import { encounterComponentRadiation } from "./location/componentRadiation";
import { encounterDamageComponent } from "./location/damageComponent";
import { encounterSickness } from "./location/sickness";

export function* resolveLocation(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	spacecraftID: SpacecraftID,
	locationID: LocationID,
	years: number
): Coroutine {
	const location = getLocation(model, locationID);
	if (!location.explorable)
		throw new Error("maneuver location hazard must be explorable!");

	if (!location.revealed) {
		// if i.e. suborbital flight and spacecraft has astronauts,
		// optionally hide information from other players
		if (location.astronautOnly) {
			if (doesSpacecraftHaveAstronaut(model, spacecraftID)) {
				const { reveal } = yield* getChoice(model, {
					type: "reveal_location",
					agencyID,
					spacecraftID,
					locationID,
					locationHazard: location.hazard,
				});

				if (reveal) {
					// if the player reveals the location, proceed as normal
					revealLocation(model, logger, locationID, agencyID);
				} else if (location.astronautOnly) {
					// otherwise, if i.e. suborbital flight, kill every astronaut
					const spacecraft = getSpacecraft(model, spacecraftID);
					for (const componentID of spacecraft.componentIDs) {
						const component = getComponent(model, componentID);
						if (isComponentOfType(model, component, "astronaut"))
							destroyComponent(model, logger, componentID);
					}

					logger("after")`${[
						"agency",
						agencyID,
					]} chose not to reveal the location hazard on ${[
						"location",
						locationID,
					]}`;

					return logger("before")`all astronauts onboard ${[
						"spacecraft",
						spacecraftID,
					]} were killed`;
				}
			}
		} else {
			// non-astronaut-only locations reveal unconditionally
			revealLocation(model, logger, locationID, agencyID);
		}
	}

	// iterate through each location effect
	for (let i = 0; i < location.hazard.effects.length; i++) {
		const effect = location.hazard.effects[i];
		switch (effect.type) {
			case "spacecraft_destroyed":
				destroySpacecraft(model, logger, spacecraftID);
				break;
			case "sickness":
				encounterSickness(model, logger, spacecraftID, effect.severity);
				break;
			case "solar_radiation":
				yield* encounterAstronautRadiation(
					model,
					logger,
					agencyID,
					spacecraftID,
					effect.severity * years
				);
				break;
			// outer planets
			case "astronaut_radiation":
				yield* encounterAstronautRadiation(
					model,
					logger,
					agencyID,
					spacecraftID,
					effect.severity
				);
				break;
			case "component_radiation":
				encounterComponentRadiation(
					model,
					logger,
					agencyID,
					spacecraftID,
					effect.severity
				);
				break;
			case "damage_component":
				encounterDamageComponent(
					model,
					logger,
					agencyID,
					spacecraftID,
					effect.severity
				);
				break;
		}
	}
}
