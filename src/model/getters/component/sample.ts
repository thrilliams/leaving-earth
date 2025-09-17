import type { MatchReadonly, MaybeDraft } from "../../getters";
import type {
	ComponentID,
	LocationHazardEffect,
	LocationHazardEffectType,
	Model,
} from "../../../model";
import { getComponent } from "../component";
import { getLocation } from "../location";
import { getComponentDefinition } from "./definition";

export function getSampleEffectOfType<
	M extends MaybeDraft<Model>,
	T extends LocationHazardEffectType
>(model: M, sampleID: ComponentID, effectType: T) {
	const sample = getComponent(model, sampleID);

	const definition = getComponentDefinition(model, sample.type);
	if (definition.type !== "sample") return;

	const location = getLocation(model, definition.locationID);
	if (!location.explorable) return;

	const sampleEffect = location.hazard?.effects.find(
		({ type }) => type === effectType
	);

	if (sampleEffect !== undefined)
		return sampleEffect as MatchReadonly<M, LocationHazardEffect<T>>;
}
