import z from "zod";
import {
	doesComponentExist,
	getComponent,
	getComponentDefinition,
	getSpacecraft,
} from "../../getters";
import { ComponentID, type Model } from "../../../model";
import type { FireRocketDecision } from "../../decision/decisionTypes/FireRocketDecision";
import { BaseChoice } from "../Choice";

export type FireRocketChoice = z.infer<ReturnType<typeof validateFireRocket>>;

export const validateFireRocket = (
	model: Model,
	decision: FireRocketDecision
) =>
	BaseChoice.extend({
		type: z.literal("fire_rocket"),
		componentID: ComponentID.superRefine((componentID, ctx) => {
			if (!doesComponentExist(model, componentID))
				return ctx.addIssue({
					message: "selected rocket does not exist",
					code: "custom",
				});

			const spacecraft = getSpacecraft(model, decision.spacecraftID);
			if (!spacecraft.componentIDs.includes(componentID))
				ctx.addIssue({
					message: "selected rocket not present on spacecraft",
					code: "custom",
				});

			const component = getComponent(model, componentID);
			if (component.damaged)
				ctx.addIssue({
					message: "selected component damaged",
					code: "custom",
				});

			const componentDefinition = getComponentDefinition(
				model,
				component.type
			);
			if (
				componentDefinition.type !== "rocket" &&
				componentDefinition.type !== "ion_thruster"
			)
				ctx.addIssue({
					message:
						"selected component not a rocket or an ion thruster",
					code: "custom",
				});
		}).optional(),
	});
