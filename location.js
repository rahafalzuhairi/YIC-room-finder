/* The location of the user on the map, and the route from it to any room.
   This file is loaded before functionality.js and shares its elements and functions. */

const locationBtn = document.getElementById('locationBtn');
const clearLocationBtn = document.getElementById('clearLocationBtn');
const locationText = document.getElementById('locationText');
const mapHint = document.getElementById('mapHint');

let currentLocation = null;     // { floor, x, y, room }, the room only when a room was chosen
let pickingLocation = false;    // true while the next tap on the map sets the location
let savedRoom = null;           // the searched room, kept while the location is being picked


/* ---------- Choosing the location ---------- */

function startPicking() {
    if (!dataLoaded) return;
    pickingLocation = true;
    savedRoom = currentRoom;
    writeLocation();
}

function stopPicking() {
    pickingLocation = false;
    writeLocation();
}

// Show the searched room again, with the route from the new location
function displaySavedRoom() {
    const room = savedRoom || currentRoom;
    savedRoom = null;
    searchInput.value = room ? room["room-code"] : '';
    if (room) {
        displayRoom(room);
        updateUrl(room);
    } else {
        resetDisplay();
        displayFloor(currentLocation ? currentLocation.floor : currentFloor);
    }
}

function setLocation(newLocation) {
    currentLocation = newLocation;
    stopPicking();
    displaySavedRoom();
}

// The user chose a room as the location, from the map or from the search
function setRoomLocation(room) {
    const door = getDoor(room);
    setLocation({ floor: getFloorNumber(room), x: door.x, y: door.y, room });
}

// The user tapped the map outside the rooms: use the nearest walking line
function setPointLocation(clientX, clientY) {
    const box = svgContainer.getBoundingClientRect();
    const unit = mapView.width / box.width;
    const point = getNearestPoint(currentFloor, mapView.x + (clientX - box.left) * unit, mapView.y + (clientY - box.top) * unit);
    setLocation({ floor: currentFloor, x: point[0], y: point[1], room: null });
}

function writeLocation() {
    let place = translate('centerLable');
    if (currentLocation) {
        place = currentLocation.room ? currentLocation.room["room-code"] : translate('myPoint');
        place += ` (${translate(`floor${currentLocation.floor}`)})`;
    }
    setText(locationText, translate('fromPlace', { place }));
    locationBtn.textContent = translate(pickingLocation ? 'cancelPicking' : currentLocation ? 'changeLocation' : 'locationBtn');
    locationBtn.setAttribute('aria-pressed', String(pickingLocation));
    clearLocationBtn.style.display = currentLocation && !pickingLocation ? 'block' : 'none';
    svgContainer.classList.toggle('picking-location', pickingLocation);
    mapHint.classList.toggle('picking-hint', pickingLocation);
    mapHint.dataset.text = pickingLocation ? 'pickHint' : 'mapHint';
    setText(mapHint, translate(mapHint.dataset.text));
}

locationBtn.addEventListener('click', () => {
    if (!pickingLocation) {
        startPicking();
        return;
    }
    // Cancel: a search made while picking may have hidden the room
    stopPicking();
    if (savedRoom && savedRoom !== currentRoom) displaySavedRoom();
    savedRoom = null;
});

clearLocationBtn.addEventListener('click', () => {
    currentLocation = null;
    stopPicking();
    displaySavedRoom();
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pickingLocation) locationBtn.click();
});


/* ---------- Walking lines ----------
   The middle of every hallway: [x1, y1, x2, y2] on the map.
   Lines that cross each other are connected automatically. */

const centerTop = 1516;         // the Central Area side of the Classes Building
const centerBottom = 2015;      // the Central Area side of the Labs Building
const hallEnds = { left: 250, right: 745 };
const stairsCost = 250;         // so nobody is sent up and down without a reason

// The same on both floors
const sharedLines = [
    // Classes Building corridors
    [193, 224, 805, 224], [193, 224, 193, 1050], [805, 224, 805, 1050], [193, 1050, 950, 1050], [499, 224, 499, 700],
    // Labs Building corridors
    [193, 3140, 805, 3140], [193, 2481, 193, 3140], [805, 2481, 805, 3140], [193, 2481, 950, 2481], [499, 2800, 499, 3140],
    // Around the Central Area
    [237, centerTop, 762, centerTop], [237, centerBottom, 762, centerBottom],
    [237, centerTop, 237, centerBottom], [762, centerTop, 762, centerBottom]
];

const walkLines = {
    0: [
        ...sharedLines,
        [499, 1050, 499, centerTop], [499, centerBottom, 499, 2481],
        // Through the garden: the 5th number makes it longer, so it is used only by people who are in it
        [499, centerTop, 499, centerBottom, 2.5],
        [hallEnds.left, 1320, hallEnds.right, 1320], [hallEnds.left, 2216, hallEnds.right, 2216],
        [436, 1118, 499, 1118], [436, 2414, 499, 2414],
        // Side entrances
        [60, 1734, 237, 1734], [762, 1734, 940, 1734]
    ],
    1: [
        ...sharedLines,
        [436, 1179, 499, 1179], [436, 2353, 499, 2353],
        // Around the opening of the Classes Building
        [499, 1050, 499, 1224], [392, 1224, 606, 1224], [392, 1444, 606, 1444], [392, 1224, 392, 1444], [606, 1224, 606, 1444],
        [499, 1444, 499, centerTop], [hallEnds.left, 1320, 392, 1320], [606, 1320, hallEnds.right, 1320],
        // Around the opening of the Labs Building
        [499, 2313, 499, 2481], [392, 2313, 606, 2313], [392, 2100, 606, 2100], [392, 2100, 392, 2313], [606, 2100, 606, 2313],
        [499, centerBottom, 499, 2100], [hallEnds.left, 2216, 392, 2216], [606, 2216, hallEnds.right, 2216]
    ]
};

function getDistance(a, b) {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function getPointOnLine(line, x, y) {
    const [x1, y1, x2, y2] = line;
    return [Math.min(Math.max(x, x1), x2), Math.min(Math.max(y, y1), y2)];
}

function getNearestPoint(floorNumber, x, y) {
    const points = walkLines[floorNumber].map(line => getPointOnLine(line, x, y));
    return points.reduce((best, point) => getDistance(point, [x, y]) < getDistance(best, [x, y]) ? point : best);
}

// From the walking line to the door of the room
function getDoorPoints(room) {
    const door = getDoor(room);
    const lines = routePoints[room.building];
    const type = getRouteType(room);
    const end = [door.x, door.y];
    if (type === 'many') return [[corridorX[door.mapSide], door.y], end];
    if (type === 'single') return [[door.x, lines.corridor], end];
    if (type === 'hall-office') return [[door.x, lines.hall], end];
    return [[hallEnds[door.mapSide], lines.hall], [hallEnds[door.mapSide], door.y], end];
}

// Every place where the walking lines meet, with the distances between them
function getWalkMap(extraPoints) {
    const walkMap = new Map();
    const getKey = (floorNumber, point) => `${floorNumber}:${point.map(Math.round).join(',')}`;
    const addPlace = (floorNumber, point) => {
        const key = getKey(floorNumber, point);
        if (!walkMap.has(key)) walkMap.set(key, { floor: floorNumber, point, links: [] });
        return walkMap.get(key);
    };
    const connect = (a, b, length) => {
        a.links.push({ place: b, length });
        b.links.push({ place: a, length });
    };

    [0, 1].forEach(floorNumber => {
        walkLines[floorNumber].forEach(line => {
            const [x1, y1, x2, y2, weight = 1] = line;
            const points = [[x1, y1], [x2, y2]];
            walkLines[floorNumber].forEach(other => {
                if ((x1 === x2) === (other[0] === other[2])) return;
                points.push(x1 === x2 ? [x1, other[1]] : [other[0], y1]);
                const crossing = points[points.length - 1];
                if (getDistance(getPointOnLine(other, ...crossing), crossing) > 0) points.pop();
            });
            extraPoints.forEach(extra => {
                if (extra.floor === floorNumber) points.push(extra.point);
            });
            const places = points
                .filter(point => getDistance(getPointOnLine(line, ...point), point) < 0.5)
                .sort((a, b) => a[0] + a[1] - b[0] - b[1])
                .map(point => addPlace(floorNumber, point));
            places.slice(1).forEach((place, index) => {
                if (place !== places[index]) connect(places[index], place, getDistance(place.point, places[index].point) * weight);
            });
        });
    });

    Object.values(routePoints).forEach(lines => {
        connect(addPlace(0, [stairsX, lines.stairsUp]), addPlace(1, [stairsX, lines.stairsExit]), stairsCost);
    });
    return { walkMap, getKey };
}

// Dijkstra: always continue from the nearest place that is not visited yet
function findPath(start, end) {
    const { walkMap, getKey } = getWalkMap([start, end]);
    const startPlace = walkMap.get(getKey(start.floor, start.point));
    const endPlace = walkMap.get(getKey(end.floor, end.point));
    const waiting = new Set([startPlace]);
    const done = new Set();
    startPlace.total = 0;

    while (waiting.size) {
        const place = [...waiting].reduce((best, other) => other.total < best.total ? other : best);
        if (place === endPlace) break;
        waiting.delete(place);
        done.add(place);
        place.links.forEach(link => {
            const total = place.total + link.length;
            if (done.has(link.place) || total >= (link.place.total ?? Infinity)) return;
            link.place.total = total;
            link.place.previous = place;
            waiting.add(link.place);
        });
    }

    const path = [];
    for (let place = endPlace; place; place = place.previous) path.unshift(place);
    return path;
}

// Remove repeated points and the points in the middle of a straight line
function simplifyPoints(points) {
    const result = [];
    points.forEach(point => {
        const last = result[result.length - 1];
        if (last && getDistance(last, point) < 1) return;
        const before = result[result.length - 2];
        const isStraight = before && Math.abs((last[0] - before[0]) * (point[1] - last[1]) - (last[1] - before[1]) * (point[0] - last[0])) < 1;
        // the doors of the Central Area are kept, the directions need them
        const isCenterDoor = last && last[0] === middleX && (last[1] === centerTop || last[1] === centerBottom);
        if (isStraight && !isCenterDoor) result.pop();
        result.push(point);
    });
    return result;
}

// Same result as getRoute, but starting from the location of the user
function getLocationRoute(room) {
    const floorNumber = getFloorNumber(room);
    if (currentLocation.room === room) {
        return { from: floorNumber, [floorNumber]: [[currentLocation.x, currentLocation.y]] };
    }
    const startPoints = currentLocation.room
        ? getDoorPoints(currentLocation.room).reverse()
        : [[currentLocation.x, currentLocation.y]];
    const endPoints = getDoorPoints(room);
    const path = findPath(
        { floor: currentLocation.floor, point: startPoints[startPoints.length - 1] },
        { floor: floorNumber, point: endPoints[0] }
    );

    const route = { from: currentLocation.floor };
    route[currentLocation.floor] = [...startPoints];
    path.forEach(place => {
        route[place.floor] = route[place.floor] || [];
        route[place.floor].push(place.point);
    });
    route[floorNumber].push(...endPoints);
    [0, 1].forEach(number => {
        if (route[number]) route[number] = simplifyPoints(route[number]);
    });
    return route;
}


/* ---------- Directions from the location ---------- */

// The parts of the walk on one floor: { a, b, x, y, length, area }, x and y are the walking direction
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

    const isInside = (point, x1, y1, x2, y2) => point[0] >= x1 && point[0] <= x2 && point[1] >= y1 && point[1] <= y2;
    parts.forEach(part => {
        const ends = [part.a, part.b];
        if (ends.some(point => point[0] === stairsX)) part.area = 'stairs';
        else if (ends.every(point => isInside(point, 0, centerTop, 1000, centerBottom))) part.area = 'center';
        else if (floorNumber === 1 && (
            ends.every(point => isInside(point, 392, 1179, 606, 1444)) ||
            ends.every(point => isInside(point, 392, 2100, 606, 2353)))) part.area = 'opening';
        else part.area = 'hall';
    });
    return parts;
}

function getPartsTurn(before, after) {
    const cross = before.x * after.y - before.y * after.x;
    return cross === 0 ? null : cross > 0 ? 'right' : 'left';
}

// Something the person can see at the end of this part: a room, the stairs or the Central Area (or null)
function getPlaceAhead(part, floorNumber) {
    const places = roomData
        .filter(room => getFloorNumber(room) === floorNumber && room !== currentLocation.room)
        .map(room => ({ point: Object.values(getDoor(room)), text: room["room-code"] }));
    Object.values(routePoints).forEach(lines => {
        places.push({ point: [stairsX, floorNumber === 0 ? lines.stairsUp : lines.stairsExit], text: translate('theStairs') });
    });
    places.push({ point: [middleX, centerTop], text: translate('theCenter') });
    places.push({ point: [middleX, centerBottom], text: translate('theCenter') });

    const ahead = places.map(({ point, text }) => {
        const moveX = point[0] - part.a[0], moveY = point[1] - part.a[1];
        return {
            text,
            forward: moveX * part.x + moveY * part.y - part.length,
            side: Math.abs(moveX * part.y - moveY * part.x)
        };
    }).filter(place => place.side < 110 && place.forward > -60 && place.forward < 250);
    ahead.sort((a, b) => Math.abs(a.forward) - Math.abs(b.forward));
    return ahead.length ? ahead[0].text : null;
}

function getLocationDirections(room, route) {
    const code = room["room-code"];
    if (currentLocation.room === room) return [translate('alreadyHere', { code })];

    const steps = [];
    const floorNumbers = route[1 - route.from] ? [route.from, 1 - route.from] : [route.from];
    floorNumbers.forEach((floorNumber, index) => {
        const isLastFloor = index === floorNumbers.length - 1;
        const parts = getParts(route[floorNumber], floorNumber);
        const last = parts.length - 1;
        const placeOf = part => getPlaceAhead(part, floorNumber);
        const addStep = (key, values) => steps.push(translate(key, values));
        // "turn left and walk towards the stairs", or only "turn left" when there is nothing to walk to
        const addTurn = (key, part, values) => {
            const place = placeOf(part);
            if (place) addStep(`${key}Towards`, { ...values, place });
            else addStep(key === 'turn' ? 'turnOnly' : key, values);
        };
        // The last small part, from the hallway to the door
        const isDoorPart = i => i === last && isLastFloor && parts[i].length < (getRouteType(room) === 'hall-big' ? 30 : 65);
        let turnWritten = false;

        for (let i = 0; i <= last; i++) {
            const part = parts[i], before = parts[i - 1], next = parts[i + 1];
            const isStart = i === 0 && index === 0;
            const nextIsLast = i + 1 === last;
            const turn = before && getPartsTurn(before, part);

            if (i === last && isLastFloor) {
                if (isStart && currentLocation.room) addStep('leaveStraight', { code: currentLocation.room["room-code"] });
                // The big rooms are at the end of the hall, so the turn into the hall is a step
                if (turn && !isDoorPart(i) && !turnWritten && before.area !== 'opening') addStep('turnOnly', { side: translate(turn) });
                steps.push(getLastStep(room, before, part));
            } else if (i === last) {
                const key = floorNumber === 0 ? 'takeStairs' : 'takeStairsDown';
                if (turn) addStep(key, { side: translate(turn) });
                else addStep('takeStairsHere', { floor: translate(`floor${1 - floorNumber}`) });
            } else if (part.area === 'center' || part.area === 'opening') {
                // Several small turns around the same area are one step
                while (parts[i + 1].area === part.area) i++;
                const after = parts[i + 1];
                if (part.area === 'center') {
                    addStep('crossCenter', { building: translate(after.y < 0 ? 'classesLable' : 'labsLable') });
                    i++;
                } else {
                    const isEnd = i + 1 === last;
                    const place = isEnd ? (isLastFloor ? code : translate('theStairs')) : placeOf(after) || translate('theStairs');
                    addStep('goAround', { place });
                    if (!isEnd) i++;
                }
            } else if (part.area === 'stairs' && i === 0 && !isStart) {
                if (next.area === 'opening') {
                    addStep('leaveStairs');
                } else {
                    const side = translate(getPartsTurn(part, next));
                    if (isDoorPart(i + 2)) addStep('leaveStairsTurn', { side });
                    else addTurn('leaveStairsTurn', next, { side });
                    i++;
                }
            } else if (isStart && currentLocation.room) {
                const values = { code: currentLocation.room["room-code"] };
                const side = getPartsTurn(part, next);
                if (next.area === 'hall' && side && !isDoorPart(i + 1)) {
                    values.side = translate(side);
                    if (nextIsLast) {
                        addStep('leaveRoom', values);
                        turnWritten = true;
                    } else {
                        if (isDoorPart(i + 2)) addStep('leaveRoom', values);
                        else addTurn('leaveRoom', next, values);
                        i++;
                    }
                } else {
                    addStep('leaveStraight', values);
                }
            } else if (isStart) {
                addStep('fromPoint', { place: placeOf(part) || translate('corridorEnd') });
            } else if (!turn) {
                addStep('walkTowards', { place: placeOf(part) || translate('corridorEnd') });
            } else if (isDoorPart(i + 1)) {
                addStep('turnOnly', { side: translate(turn) });
            } else {
                addTurn('turn', part, { side: translate(turn) });
            }
        }
    });
    return steps;
}

// Where the room is when the person reaches it
function getLastStep(room, before, part) {
    const code = room["room-code"];
    const type = getRouteType(room);
    const neighbors = roomData.filter(other =>
        other["path-id"] === room["path-id"] && other.location === room.location);
    const door = getDoor(room);

    if (type === 'hall-big' && part.length > 30) {
        const other = neighbors.find(neighbor => neighbor !== room);
        if (!other) return translate('roomAhead', { code });
        const isUpper = door.y < getDoor(other).y;
        return translate('roomAheadSide', { code, side: translate(isUpper === (part.x > 0) ? 'left' : 'right') });
    }

    const turn = before && getPartsTurn(before, part);
    if (!turn) return translate(currentLocation.room || before ? 'roomAhead' : 'roomHere', { code });

    // Count the doors on the same side that the person passes in this corridor
    const walk = neighbor => {
        const place = getDoor(neighbor);
        return (place.x - before.a[0]) * before.x + (place.y - before.a[1]) * before.y;
    };
    const count = neighbors.filter(neighbor =>
        neighbor !== currentLocation.room && walk(neighbor) > 1 && walk(neighbor) <= walk(room)).length;
    if (neighbors.length === 1 || type === 'hall-big' || count === 0) return translate('roomSide', { code, side: translate(turn) });
    return translate('roomCount', { code, side: translate(turn), count: formatCount(count) });
}
