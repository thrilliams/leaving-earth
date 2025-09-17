# leaving earth

this is a digital implementation of the (rules for the) board game _leaving
earth_, designed by joe fatula and published by the lumenaris group, inc. it
used to define the game in the terms of my _laika_ engine, but now uses the
trusty javascript generator function as a native replacement with a lot less
boilerplate. this repository does not implement any client ui for the game. for
this, please look to the
[singleplayer terminal interface](https://github.com/thrilliams/leaving-earth-cli)
or [multiplayer web app] (this doesn't exist yet).

### planned features

-   ~~add verbose & contextual logging for relevant changes to game state~~
    <!-- done! structurally mostly a thing from laika --> done! probably wants something like localization because this is just plain text with things in it
-   ~~modularize expansion features and allow dynamically loading them at
    setup~~ done! typing is slightly looser now as a consequence but most major
    functionality is unchanged thanks to our robust suite of helper functions
    -   ~~mercury the first of these to expirement with dynamic type adaptation
        for the environment of the game~~ done! honestly not that many changes
        were made here. this mini-expansion adds one maneuver, three locations,
        one component definition, and three missions. that's ok
    -   ~~outer planets second, both chronologically and in order of scope~~
        done! reasonably invasive and requiring a rewrite of a lot of maneuver
        and mission logic, but pretty tame compared to stations
        -   still missing accelerated setup option
    -   stations next, which requires a lot more invasive modification, esp. for
        cooperative agencies
    -   fan-made content and "modding" last, after a plausible system has been
        developed for modular content addition
-   as with laika, hidden state and choice queueing using selector functions and
    state rollback
