import type { Draft } from "immer";
import type { ComponentID, Model } from "../model";
import { getComponentDefinition } from "../model/getters";
import type { Logger } from "./logging";

export function destroyComponent(
	model: Draft<Model>,
	logger: Logger,
	componentID: ComponentID,
	killAstronauts = true
) {
	for (const agency of model.agencies) {
		if (killAstronauts) {
			for (const component of agency.components) {
				if (component.id !== componentID) continue;
				const definition = getComponentDefinition(
					model,
					component.type
				);

				if (definition.type === "astronaut") {
					agency.deadAstronauts.push(component);
					logger("before")`${["component", componentID]} was killed`;
				}
			}
		}

		agency.components = agency.components.filter(
			({ id }) => id !== componentID
		);

		for (const spacecraft of agency.spacecraft) {
			spacecraft.componentIDs = spacecraft.componentIDs.filter(
				(id) => id !== componentID
			);
		}

		// clean up empty spacecraft
		agency.spacecraft = agency.spacecraft.filter(
			({ componentIDs }) => componentIDs.length > 0
		);
	}
}
