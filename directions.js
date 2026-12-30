/* The written steps of a route (the sentences themselves are in i18n.js).
   1. getDirections: the steps from the Central Area
   2. getLocationDirections: the steps from the location of the user */

/* ---------- From the Central Area ---------- */

// Is c on the left or on the right for a person walking from a to b?
function getTurn(a, b, c) {
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    return cross > 0 ? 'right' : 'left';
}

// Steps written from the route itself, so the text always matches the map
function getDirections(room) {
    const route = getRoute(room);
    if (!route) return [room.direction];
    if (currentLocation) return getLocationDirections(room, route);

    const floorNumber = getFloorNumber(room);
    const type = getRouteType(room);
    const points = route[floorNumber];
    const turn = room["path-id"].includes('left') ? 'left' : 'right';
    const steps = [translate(room.building === 'Labs Building' ? 'goLabs' : 'goClasses')];
    const values = {
        turn: translate(turn),
        opposite: translate(turn === 'left' ? 'right' : 'left')
    };

    if (floorNumber === 1) {
        steps.push(translate('takeStairs', { side: translate(getTurn(...route[0])) }));
        values.exit = translate(getTurn(points[0], points[1], points[2]));
    }
    const area = type === 'many' ? 'Corridor' : type === 'single' ? 'Single' : 'Hall';
    steps.push(translate((floorNumber === 0 ? 'ground' : 'first') + area, values));

    // The rooms on the same side, ordered from the nearest door
    const neighbors = getNeighbors(room);
    const door = getDoor(room);
    const code = room["room-code"];

    if (type === 'hall-big') {
        const other = neighbors.find(neighbor => neighbor !== room);
        if (other) {
            const isUpper = door.y < getDoor(other).y;
            const side = isUpper === (door.mapSide === 'right') ? 'left' : 'right';
            steps.push(translate('roomAheadSide', { code, side: translate(side) }));
        } else {
            steps.push(translate('roomAhead', { code }));
        }
        return steps;
    }

    const side = translate(getTurn(...points.slice(-3)));
    if (neighbors.length > 1) {
        const walk = neighbor => {
            const place = getDoor(neighbor);
            return type === 'many' ? Math.abs(place.y - routePoints[room.building].corridor) : Math.abs(place.x - middleX);
        };
        const count = neighbors.filter(neighbor => walk(neighbor) <= walk(room)).length;
        steps.push(translate('roomCount', { code, side, count: formatCount(count) }));
    } else {
        steps.push(translate('roomSide', { code, side }));
    }
    return steps;
}


/* ---------- From the location of the user ----------
   The walk on each floor is cut into straight parts. Every step function below
   returns { steps, used }: the sentences, and how many parts they describe. */

function getLocationDirections(room, route) {
    if (currentLocation.room === room) return [translate('alreadyHere', { code: room["room-code"] })];

    const roomFloor = getFloorNumber(room);
    const floorNumbers = roomFloor === route.from ? [roomFloor] : [route.from, roomFloor];
    return floorNumbers.flatMap(floorNumber => getFloorSteps({
        room,
        floorNumber,
        parts: getParts(route[floorNumber], floorNumber),
        isStartFloor: floorNumber === route.from,
        isRoomFloor: floorNumber === roomFloor
    }));
}

function getFloorSteps(walk) {
    const allSteps = [];
    let index = 0;
    while (index < walk.parts.length) {
        const { steps, used } = getNextStep(walk, index);
        allSteps.push(...steps);
        index += used;
    }
    return allSteps;
}

// Choose the kind of the next step
function getNextStep(walk, index) {
    const { parts, isStartFloor, isRoomFloor } = walk;
    if (index === parts.length - 1) return isRoomFloor ? getArriveStep(walk, index) : getTakeStairsStep(walk, index);
    if (parts[index].area === 'center') return getCenterStep(walk, index);
    if (parts[index].area === 'opening') return getOpeningStep(walk, index);
    if (index > 0) return getTurnStep(walk, index);
    if (!isStartFloor) return getLeaveStairsStep(walk);
    return currentLocation.room ? getLeaveRoomStep(walk) : getLeavePointStep(walk);
}


/* ---------- The first step on a floor ---------- */

function getLeavePointStep(walk) {
    const place = getPlaceAhead(walk, 0) || translate('corridorEnd');
    return { steps: [translate('fromPoint', { place })], used: 1 };
}

function getLeaveRoomStep(walk) {
    const [door, hall] = walk.parts;
    const code = currentLocation.room["room-code"];
    const side = getPartsTurn(door, hall);
    if (!side || hall.area !== 'hall' || isDoorPart(walk, 1)) {
        return { steps: [translate('leaveStraight', { code })], used: 1 };
    }
    // When the hall ends at the room, it is described again by the last step
    const isHallLast = walk.parts.length === 2;
    return { steps: [writeTurn(walk, 1, 'leaveRoom', side, { code })], used: isHallLast ? 1 : 2 };
}

function getLeaveStairsStep(walk) {
    const [stairs, hall] = walk.parts;
    if (hall.area === 'opening') return { steps: [translate('leaveStairs')], used: 1 };
    return { steps: [writeTurn(walk, 1, 'leaveStairsTurn', getPartsTurn(stairs, hall))], used: 2 };
}


/* ---------- The steps in the middle ---------- */

function getTurnStep(walk, index) {
    const side = getPartsTurn(walk.parts[index - 1], walk.parts[index]);
    if (side) return { steps: [writeTurn(walk, index, 'turn', side)], used: 1 };
    const place = getPlaceAhead(walk, index) || translate('corridorEnd');
    return { steps: [translate('walkTowards', { place })], used: 1 };
}

// All the small turns inside the Central Area are one step, with the entrance of the building after it
function getCenterStep(walk, index) {
    const count = countSameArea(walk.parts, index);
    const entrance = walk.parts[index + count];
    const building = translate(entrance.y < 0 ? 'classesLable' : 'labsLable');
    return { steps: [translate('crossCenter', { building })], used: count + 1 };
}

// All the small turns around an opening of the first floor are one step
function getOpeningStep(walk, index) {
    const count = countSameArea(walk.parts, index);
    const next = index + count;
    const isNextLast = next === walk.parts.length - 1;
    let place = translate('theStairs');
    if (isNextLast && walk.isRoomFloor) place = walk.room["room-code"];
    else if (!isNextLast) place = getPlaceAhead(walk, next) || place;
    return { steps: [translate('goAround', { place })], used: isNextLast ? count : count + 1 };
}


/* ---------- The last step on a floor ---------- */

function getTakeStairsStep(walk, index) {
    const side = index > 0 && getPartsTurn(walk.parts[index - 1], walk.parts[index]);
    const text = side
        ? translate(walk.floorNumber === 0 ? 'takeStairs' : 'takeStairsDown', { side: translate(side) })
        : translate('takeStairsHere', { floor: translate(`floor${1 - walk.floorNumber}`) });
    return { steps: [text], used: 1 };
}

function getArriveStep(walk, index) {
    const part = walk.parts[index], before = walk.parts[index - 1];
    const startRoom = walk.isStartFloor && currentLocation.room;
    const steps = [];
    if (!before) {
        if (startRoom) steps.push(translate('leaveStraight', { code: startRoom["room-code"] }));
    } else {
        // The big rooms are at the end of a hall, so the turn into the hall is written too
        const side = getPartsTurn(before, part);
        const isWritten = before.area === 'opening' || (startRoom && index === 1);
        if (side && !isWritten && !isDoorPart(walk, index)) steps.push(translate('turn', { side: translate(side) }));
    }
    steps.push(getRoomPlace(walk.room, before, part));
    return { steps, used: 1 };
}

// Where the room is when the person reaches it
function getRoomPlace(room, before, part) {
    const code = room["room-code"];
    const type = getRouteType(room);
    const neighbors = getNeighbors(room);

    if (type === 'hall-big' && part.length > 30) {
        const other = neighbors.find(neighbor => neighbor !== room);
        if (!other) return translate('roomAhead', { code });
        const isUpper = getDoor(room).y < getDoor(other).y;
        return translate('roomAheadSide', { code, side: translate(isUpper === (part.x > 0) ? 'left' : 'right') });
    }

    const turn = before && getPartsTurn(before, part);
    if (!turn) return translate(currentLocation.room || before ? 'roomAhead' : 'roomHere', { code });
    const side = translate(turn);

    // Count the doors on the same side that the person passes in this corridor
    const getWalked = neighbor => {
        const door = getDoor(neighbor);
        return (door.x - before.a[0]) * before.x + (door.y - before.a[1]) * before.y;
    };
    const count = neighbors.filter(neighbor =>
        neighbor !== currentLocation.room && getWalked(neighbor) > 1 && getWalked(neighbor) <= getWalked(room)).length;
    if (neighbors.length === 1 || type === 'hall-big' || count === 0) return translate('roomSide', { code, side });
    return translate('roomCount', { code, side, count: formatCount(count) });
}


/* ---------- Helpers ---------- */

// "turn left and walk towards the stairs", or only "turn left" when the walk after it is short
function writeTurn(walk, index, key, side, values = {}) {
    const isShort = index === walk.parts.length - 1 || isDoorPart(walk, index + 1);
    const place = isShort ? null : getPlaceAhead(walk, index);
    return translate(place ? `${key}Towards` : key, { ...values, side: translate(side), place });
}

// The last small part, from the hallway to the door
function isDoorPart({ room, parts, isRoomFloor }, index) {
    const maxLength = getRouteType(room) === 'hall-big' ? 30 : 65;
    return isRoomFloor && index === parts.length - 1 && parts[index].length < maxLength;
}

function countSameArea(parts, index) {
    let count = 1;
    while (parts[index + count].area === parts[index].area) count++;
    return count;
}

// The rooms on the same side of the same corridor
function getNeighbors(room) {
    return roomData.filter(other =>
        other["path-id"] === room["path-id"] && other.location === room.location);
}

function getPartsTurn(before, after) {
    const cross = before.x * after.y - before.y * after.x;
    return cross === 0 ? null : cross > 0 ? 'right' : 'left';
}

// Something the person can see at the end of a part: a room, the stairs or the Central Area (or null)
function getPlaceAhead({ parts, floorNumber }, index) {
    const part = parts[index];
    const places = roomData
        .filter(room => getFloorNumber(room) === floorNumber && room !== currentLocation.room)
        .map(room => ({ ...getDoor(room), text: room["room-code"] }));
    Object.values(routePoints).forEach(lines => {
        places.push({ x: stairsX, y: floorNumber === 0 ? lines.stairsUp : lines.stairsExit, text: translate('theStairs') });
    });
    [centerTop, centerBottom].forEach(y => places.push({ x: middleX, y, text: translate('theCenter') }));

    // forward: how far the place is after the end of the part, side: how far it is to the left or right
    const ahead = places.map(({ x, y, text }) => {
        const moveX = x - part.a[0], moveY = y - part.a[1];
        return {
            text,
            forward: moveX * part.x + moveY * part.y - part.length,
            side: Math.abs(moveX * part.y - moveY * part.x)
        };
    }).filter(place => place.side < 110 && place.forward > -60 && place.forward < 250);
    ahead.sort((a, b) => Math.abs(a.forward) - Math.abs(b.forward));
    return ahead.length ? ahead[0].text : null;
}

// Cut the route on one floor into straight parts: { a, b, length, x, y, area }
// a and b are the two ends, x and y are the walking direction
function getParts(points, floorNumber) {
    const parts = points.slice(1).map((b, index) => {
        const a = points[index];
        const length = getDistance(a, b);
        return { a, b, length, x: Math.round((b[0] - a[0]) / length), y: Math.round((b[1] - a[1]) / length) };
    });

    // A very small step to the side is not a turn
    for (let i = 1; i < parts.length - 1; i++) {
        const before = parts[i - 1], after = parts[i + 1];
        if (parts[i].length < 35 && before.x === after.x && before.y === after.y) {
            parts.splice(i - 1, 3, { ...before, b: after.b, length: before.length + after.length });
            i--;
        }
    }

    parts.forEach(part => {
        part.area = getArea(part, floorNumber);
    });
    return parts;
}

// stairs, center (the Central Area), opening (around the openings of the first floor) or hall
function getArea({ a, b }, floorNumber) {
    const isInside = (x1, y1, x2, y2) => [a, b].every(([x, y]) => x >= x1 && x <= x2 && y >= y1 && y <= y2);
    if (a[0] === stairsX || b[0] === stairsX) return 'stairs';
    if (isInside(0, centerTop, 1000, centerBottom)) return 'center';
    if (floorNumber === 1 && (isInside(392, 1179, 606, 1444) || isInside(392, 2100, 606, 2353))) return 'opening';
    return 'hall';
}
