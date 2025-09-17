import type { Immutable } from "immer";
import { z } from "zod";
import {
	doesAgencyOwnSpacecraft,
	doesSpacecraftExist,
	getManeuver,
	getManeuverDuration,
	getManeuverHazardsOfType,
	getManeuverOrigin,
	getSpacecraft,
} from "../../../getters";
import { ManeuverID, SpacecraftID, type Model } from "../../../../model";
import type { TakeActionDecision } from "../../../decision/decisionTypes/TakeActionDecision";
import { BaseTakeActionChoice } from "./ActionType";

export type PerformManeuverActionChoice = z.infer<
	ReturnType<typeof validatePerformManeuverAction>
>;

export const validatePerformManeuverAction = (
	model: Immutable<Model>,
	decision: Immutable<TakeActionDecision>
) =>
	BaseTakeActionChoice.extend({
		action: z.literal("perform_maneuver"),
		spacecraftID: SpacecraftID,
		maneuverID: ManeuverID(model.expansions),
		profileIndex: z.number().int().min(0),
		durationModifier: z.number().int(),
	}).superRefine((choice, ctx) => {
		const { agencyID } = decision;
		const { spacecraftID, maneuverID, profileIndex, durationModifier } =
			choice;

		if (!doesSpacecraftExist(model, spacecraftID))
			return ctx.addIssue({
				message: "spacecraft does not exist",
				path: ["spacecraftID"],
				code: "custom",
			});

		if (!doesAgencyOwnSpacecraft(model, agencyID, spacecraftID))
			ctx.addIssue({
				message: "spacecraft owned by another agency",
				path: ["spacecraftID"],
				code: "custom",
			});

		const maneuver = getManeuver(model, maneuverID);
		const spacecraft = getSpacecraft(model, spacecraftID);

		if (!(0 <= profileIndex && profileIndex < maneuver.profiles.length))
			ctx.addIssue({
				message: "invalid profile index",
				path: ["profileIndex"],
				code: "custom",
			});

		const profile = maneuver.profiles[profileIndex];

		if (profile.slingshot) {
			const slingshotInfo = model.maneuverWindows[profile.slingshot];
			if (slingshotInfo === undefined)
				throw new Error("maneuver slingshot is not defined");

			if (
				(model.year - slingshotInfo.firstYear) %
					slingshotInfo.interval !==
				0
			)
				ctx.addIssue({
					message: "profile slingshot window not currently open",
					path: ["profileIndex"],
					code: "custom",
				});
		}

		if (spacecraft.years !== 0)
			ctx.addIssue({
				message:
					"spacecraft currently performing a multi-year maneuver",
				path: ["spacecraftID"],
				code: "custom",
			});

		if (spacecraft.locationID !== getManeuverOrigin(model, maneuverID))
			ctx.addIssue({
				message: "spacecraft not on the origin location",
				path: ["maneuverID"],
				code: "custom",
			});

		if (profile.difficulty === null && durationModifier !== 0)
			ctx.addIssue({
				message:
					"automatic end-of-turn maneuvers may not have their duration modified",
				path: ["durationModifier"],
				code: "custom",
			});

		if (
			getManeuverDuration(model, maneuverID, profileIndex) ===
				undefined &&
			durationModifier !== 0
		)
			ctx.addIssue({
				message:
					"maneuvers without duration hazards may not have their duration modified",
				path: ["durationModifier"],
				code: "custom",
			});

		const aerobrakingHazard = getManeuverHazardsOfType(
			model,
			maneuverID,
			profileIndex,
			"aerobraking"
		);

		if (aerobrakingHazard && durationModifier !== 0)
			ctx.addIssue({
				message:
					"maneuvers with aerobraking hazards may not have their duration modified",
				path: ["durationModifier"],
				code: "custom",
			});

		// TODO: validate that selected spacecraft has enough rockets to feasibly meet thrust requirements
	});
