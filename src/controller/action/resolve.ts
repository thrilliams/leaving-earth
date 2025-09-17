import type { AgencyID, EndTurnActionChoice, Model } from "../../model";
import { getChoice } from "../choice";
import type { Logger } from "../logging";
import type { Coroutine } from "../coroutine";
import { assembleSpacecraft } from "./assembleSpacecraft";
import { buyComponent } from "./buyComponent";
import { collectSample } from "./collectSample";
import { cooperate } from "./cooperate";
import { disassembleSpacecraft } from "./disassembleSpacecraft";
import { dockSpacecraft } from "./dockSpacecraft";
import { healAstronauts } from "./healAstronauts";
import { performManeuver } from "./performManeuver";
import { repairComponents } from "./repairComponents";
import { researchAdvancement } from "./researchAdvancement";
import { separateSpacecraft } from "./separateSpacecraft";
import { surveyLocation } from "./surveyLocation";
import { collectSupplies } from "./collectSupplies";
import { discardExplorer } from "./discardExplorer";

export function* takeActionsForTurn(
	model: Model,
	logger: Logger,
	agencyID: AgencyID
): Coroutine<EndTurnActionChoice> {
	let firstOfTurn = true;

	while (true) {
		const choice = yield* getChoice(model, {
			type: "take_action",
			agencyID,
			firstOfTurn,
		});

		if (choice.action === "research_advancement") {
			researchAdvancement(model, logger, agencyID, choice);
		} else if (choice.action === "buy_component") {
			buyComponent(model, logger, agencyID, choice);
		} else if (choice.action === "assemble_spacecraft") {
			assembleSpacecraft(model, logger, agencyID, choice);
		} else if (choice.action === "disassemble_spacecraft") {
			disassembleSpacecraft(model, logger, agencyID, choice);
		} else if (choice.action === "perform_maneuver") {
			yield* performManeuver(model, logger, agencyID, choice);
		} else if (choice.action === "dock_spacecraft") {
			yield* dockSpacecraft(model, logger, agencyID, choice);
		} else if (choice.action === "separate_spacecraft") {
			yield* separateSpacecraft(model, logger, agencyID, choice);
		} else if (choice.action === "survey_location") {
			yield* surveyLocation(model, logger, agencyID, choice);
		} else if (choice.action === "collect_sample") {
			collectSample(model, logger, agencyID, choice);
		} else if (choice.action === "repair_components") {
			repairComponents(model, logger, agencyID, choice);
		} else if (choice.action === "heal_astronauts") {
			healAstronauts(model, logger, agencyID, choice);
		} else if (choice.action === "cooperate") {
			cooperate(model, logger, agencyID, choice);
		} else if (choice.action === "collect_supplies") {
			collectSupplies(model, logger, agencyID, choice);
		} else if (choice.action === "end_turn") {
			// halt
			return choice;
		}

		// outer planets
		else if (choice.action === "discard_explorer") {
			discardExplorer(model, logger, agencyID, choice);
		}

		// mark next action as not being the first for the turn
		if (firstOfTurn) firstOfTurn = false;
	}
}
