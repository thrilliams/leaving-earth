import type { LocationID } from "../Location";

export type ManeuverHazardType =
	| "duration"
	| "solar_radiation"
	| "re_entry"
	| "landing"
	| "location"
	// outer planets
	| "aerobraking"
	| "astronaut_radiation"
	| "component_radiation";

export interface BaseManeuverHazard {
	type: ManeuverHazardType;
}

export interface DurationManeuverHazard extends BaseManeuverHazard {
	type: "duration";
	years: number | "optional";
}

export interface SolarRadiationManeuverHazard extends BaseManeuverHazard {
	type: "solar_radiation";
	severity: number;
}

export interface ReEntryManeuverHazard extends BaseManeuverHazard {
	type: "re_entry";
}

export interface LandingManeuverHazard extends BaseManeuverHazard {
	type: "landing";
	optional: boolean;
}

export interface LocationManeuverHazard extends BaseManeuverHazard {
	type: "location";
	locationID: LocationID;
}

// outer planets
export interface AerobrakingManeuverHazard extends BaseManeuverHazard {
	type: "aerobraking";
}

export interface AstronautRadiationManeuverHazard extends BaseManeuverHazard {
	type: "astronaut_radiation";
	severity: number;
}

export interface ComponentRadiationManeuverHazard extends BaseManeuverHazard {
	type: "component_radiation";
	severity: number;
}

export type ManeuverHazard =
	| DurationManeuverHazard
	| SolarRadiationManeuverHazard
	| ReEntryManeuverHazard
	| LandingManeuverHazard
	| LocationManeuverHazard
	| AerobrakingManeuverHazard
	| AstronautRadiationManeuverHazard
	| ComponentRadiationManeuverHazard;
