import type { Draft } from "immer";
import { type Model, GenericID } from "../model";

export function getNextID(model: Draft<Model>): GenericID {
	return model.nextID++;
}
