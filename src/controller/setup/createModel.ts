import type { ExpansionID, MissionDifficulty } from "../../model";
import { type Model } from "../../model";
import { getNextID } from "../id";
import { getRandomElement, getRandomElements } from "../rng/array";
import { seedRandomNumberGenerator } from "../rng/number";
import { emptyModel } from "./emptyModel";
import { addMercury } from "./expansions/mercury";
import { addOuterPlanets } from "./expansions/outerPlanets";
import { possibleLocationHazards } from "./locations/possibleHazards";
import { getPossibleMissions } from "./missions/possible";
import { normalSetup } from "./missions/setup";

export type MissionSetup = Record<
	Exclude<MissionDifficulty, "explorable">,
	number
> & {
	outerPlanetsPointCap?: number;
};

export type InitializationOptions = Partial<{
	rngSeed: number;
	players: number;
	missionSetup: MissionSetup;
	expansions: ExpansionID[];
}>;

export function createModel({
	rngSeed,
	players = 1,
	missionSetup = normalSetup,
	expansions = [],
}: InitializationOptions): Model {
	// ensure expansion uniqueness
	const model = emptyModel(Array.from(new Set(expansions)));

	seedRandomNumberGenerator(model, rngSeed);

	// add expansion content
	if (expansions.includes("mercury")) addMercury(model);
	if (expansions.includes("outer_planets"))
		addOuterPlanets(model, missionSetup);

	// draw missions
	const possibleMissions = getPossibleMissions(model.expansions);

	const easyMissions = getRandomElements(
		model,
		possibleMissions["easy"],
		missionSetup["easy"]
	);

	const mediumMissions = getRandomElements(
		model,
		possibleMissions["medium"],
		missionSetup["medium"]
	);

	const hardMissions = getRandomElements(
		model,
		possibleMissions["hard"],
		missionSetup["hard"]
	);

	model.missions.push(...easyMissions, ...mediumMissions, ...hardMissions);

	// draw locations
	for (const key in possibleLocationHazards) {
		const locationID = key as keyof typeof possibleLocationHazards;

		const location = model.locations[locationID];
		if (!location) continue;

		if (!location.explorable)
			throw new Error("expected location to be explorable");

		const drawnHazard = getRandomElement(
			model,
			possibleLocationHazards[locationID]
		);
		if (!drawnHazard) throw new Error("no possible location hazards found");

		location.hazard = drawnHazard;
	}

	// add agencies
	for (let i = 0; i < players; i++) {
		model.agencies.push({
			id: getNextID(model),

			funds: 0,
			components: [],
			advancements: {},
			spacecraft: [],

			missions: [],
			deadAstronauts: [],

			passedThisYear: false,
		});
	}

	// finished
	return model;
}
