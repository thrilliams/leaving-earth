import { z } from "zod";
import type { MaybeDraft } from "../../getters";
import { AdvancementID, ComponentID, SpacecraftID } from "../../../model";
import type { ExpansionID } from "../../ExpansionID";

export const CooperateInformation = (expansions: MaybeDraft<ExpansionID[]>) =>
	z.strictObject({
		giveFunds: z.number().int().nonnegative(),
		receiveFunds: z.number().int().nonnegative(),
		giveComponentIDs: ComponentID.array(),
		receiveComponentIDs: ComponentID.array(),
		giveSpacecraftIDs: SpacecraftID.array(),
		receiveSpacecraftIDs: SpacecraftID.array(),
		giveAdvancementIDs: AdvancementID(expansions).array(),
		receiveAdvancementIDs: AdvancementID(expansions).array(),
	});

export type CooperateInformation = z.infer<
	ReturnType<typeof CooperateInformation>
>;
