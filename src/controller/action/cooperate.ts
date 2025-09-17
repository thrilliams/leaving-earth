import {
	doesAgencyHaveAdvancement,
	getAdvancement,
	getAgency,
	getSpacecraft,
} from "../../model/getters";
import type {
	AdvancementID,
	AgencyID,
	ComponentID,
	CooperateActionChoice,
	Model,
	SpacecraftID,
} from "../../model";
import type { Logger } from "../logging";
import { giveAdvancement } from "../advancement";
import { getChoice } from "../choice";

interface ResourceTransfer {
	from: AgencyID;
	to: AgencyID;
	funds: number;
	components: ComponentID[];
	spacecraft: SpacecraftID[];
	advancements: AdvancementID[];
}

function createGiveAndReceiveTransfers(
	givingAgencyID: AgencyID,
	receivingAgencyID: AgencyID,
	giveFunds: number,
	receiveFunds: number,
	giveComponentIDs: ComponentID[],
	receiveComponentIDs: ComponentID[],
	giveSpacecraftIDs: SpacecraftID[],
	receiveSpacecraftIDs: SpacecraftID[],
	giveAdvancementIDs: AdvancementID[],
	receiveAdvancementIDs: AdvancementID[]
): [ResourceTransfer, ResourceTransfer] {
	return [
		{
			from: givingAgencyID,
			to: receivingAgencyID,
			funds: giveFunds,
			components: giveComponentIDs,
			spacecraft: giveSpacecraftIDs,
			advancements: giveAdvancementIDs,
		},
		{
			from: receivingAgencyID,
			to: givingAgencyID,
			funds: receiveFunds,
			components: receiveComponentIDs,
			spacecraft: receiveSpacecraftIDs,
			advancements: receiveAdvancementIDs,
		},
	];
}

function transferComponents(
	model: Model,
	fromID: AgencyID,
	toID: AgencyID,
	componentIDs: ComponentID[]
) {
	const from = getAgency(model, fromID);
	const to = getAgency(model, toID);

	to.passedThisYear = false;
	to.components.push(
		...from.components.filter(({ id }) => componentIDs.includes(id))
	);

	from.components = from.components.filter(
		({ id }) => !componentIDs.includes(id)
	);
}

function resolveResourceTransfer(
	model: Model,
	resourceTransfer: ResourceTransfer
) {
	const from = getAgency(model, resourceTransfer.from);
	const to = getAgency(model, resourceTransfer.to);

	from.funds -= resourceTransfer.funds;
	to.funds += resourceTransfer.funds;

	transferComponents(
		model,
		resourceTransfer.from,
		resourceTransfer.to,
		resourceTransfer.components
	);

	for (const spacecraftID of resourceTransfer.spacecraft) {
		const spacecraft = getSpacecraft(model, spacecraftID);
		transferComponents(
			model,
			resourceTransfer.from,
			resourceTransfer.to,
			spacecraft.componentIDs
		);

		from.spacecraft.splice(
			from.spacecraft.findIndex(({ id }) => id === spacecraftID),
			1
		);
		to.spacecraft.push(spacecraft);
	}

	for (const advancementID of resourceTransfer.advancements) {
		// give advancement
		if (
			!doesAgencyHaveAdvancement(
				model,
				resourceTransfer.to,
				advancementID
			)
		)
			giveAdvancement(model, resourceTransfer.to, advancementID);

		// set number of outcomes
		const fromAdvancement = getAdvancement(
			model,
			resourceTransfer.from,
			advancementID
		);
		const toAdvancement = getAdvancement(
			model,
			resourceTransfer.to,
			advancementID
		);
		toAdvancement.outcomes = toAdvancement.outcomes.slice(
			0,
			fromAdvancement.outcomes.length
		);
	}
}

export function* cooperate(
	model: Model,
	logger: Logger,
	agencyID: AgencyID,
	choice: CooperateActionChoice
) {
	logger("before")`${[
		"agency",
		agencyID,
	]} proposed a cooperation agreement to ${["agency", choice.agencyID]}`;

	// check whether recepient agency accepts
	const {
		giveFunds,
		receiveFunds,
		giveComponentIDs,
		receiveComponentIDs,
		giveSpacecraftIDs,
		receiveSpacecraftIDs,
		giveAdvancementIDs,
		receiveAdvancementIDs,
	} = choice;
	const { accept } = yield* getChoice(model, {
		type: "cooperate",
		agencyID: choice.agencyID,
		fromAgencyID: agencyID,
		receiveFunds,
		giveFunds,
		receiveComponentIDs,
		giveComponentIDs,
		receiveSpacecraftIDs,
		giveSpacecraftIDs,
		receiveAdvancementIDs,
		giveAdvancementIDs,
	});

	// if they don't, announce that and halt
	if (!accept) {
		return logger("before")`${[
			"agency",
			choice.agencyID,
		]} declined to cooperate with ${["agency", agencyID]}`;
	}

	// otherwise, exchange resources
	logger("before")`${["agency", choice.agencyID]} agreed to cooperate with ${[
		"agency",
		agencyID,
	]}`;

	const [give, receive] = createGiveAndReceiveTransfers(
		agencyID,
		choice.agencyID,
		receiveFunds,
		giveFunds,
		receiveComponentIDs,
		giveComponentIDs,
		receiveSpacecraftIDs,
		giveSpacecraftIDs,
		receiveAdvancementIDs,
		giveAdvancementIDs
	);

	resolveResourceTransfer(model, give);
	resolveResourceTransfer(model, receive);
}
