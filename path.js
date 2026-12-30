/* The rooms, the hallways and the routes, as positions on the map (the svg viewBox).
   1. getRoute: the route to a room from the Central Area
   2. getLocationRoute: the shortest route from the location of the user */

/* ---------- Rooms, doors and the route from the Central Area ----------
   The numbers follow the middle of the paths drawn in the "directions" group. */

const middleX = 499;
const corridorX = { left: 193, right: 805 };    // sides of the map, not of the person walking
const hallX = { left: 392, right: 606 };        // way around the opening on the first floor

const routePoints = {
    'Labs Building':    { start: 1772, stairsUp: 2414, stairsExit: 2353, opening: 2313, hall: 2216, corridor: 2481 },
    'Classes Building': { start: 1768, stairsUp: 1118, stairsExit: 1179, opening: 1224, hall: 1320, corridor: 1050 }
};
const stairsX = 436;

function getRoomShape(room) {
    const targetId = (room["gf-match-id"] || room["room-code"]).toLowerCase();
    return document.getElementById(targetId);
}

// Corners of a room shape, as positions on the map
function getShapePoints(shape) {
    let matrix = mapSvg.createSVGMatrix();
    const path = shape.querySelector('path');
    for (let element = path; element !== rotateLayer; element = element.parentNode) {
        const transform = element.transform.baseVal.consolidate();
        if (transform) matrix = transform.matrix.multiply(matrix);
    }
    const numbers = path.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const points = [];
    for (let i = 0; i < numbers.length; i += 2) {
        points.push({
            x: matrix.a * numbers[i] + matrix.c * numbers[i + 1] + matrix.e,
            y: matrix.b * numbers[i] + matrix.d * numbers[i + 1] + matrix.f
        });
    }
    return points;
}

function getBox(points) {
    const x = points.map(point => point.x), y = points.map(point => point.y);
    const left = Math.min(...x), top = Math.min(...y);
    return { x: left, y: top, width: Math.max(...x) - left, height: Math.max(...y) - top };
}

// hall-big, hall-office, single (at the corridor entrance) or many (inside the corridor)
function getRouteType(room) {
    if (room["path-id"].includes('hall')) return room.location.startsWith('beside') ? 'hall-office' : 'hall-big';
    return room["path-id"].includes('single') ? 'single' : 'many';
}

// The door is the small part of the shape that sticks out towards the walking area
function getDoor(room) {
    const points = getShapePoints(getRoomShape(room));
    const box = getBox(points);
    const type = getRouteType(room);
    const lines = routePoints[room.building];
    const mapSide = box.x + box.width / 2 < middleX ? 'left' : 'right';

    const distance = point => {
        if (type === 'many') return Math.abs(point.x - corridorX[mapSide]);
        if (type === 'single') return Math.abs(point.y - lines.corridor);
        if (type === 'hall-office') return Math.abs(point.y - lines.hall);
        return Math.abs(point.x - middleX);
    };
    const nearest = Math.min(...points.map(distance));
    const edge = getBox(points.filter(point => distance(point) < nearest + 3));
    return { x: edge.x + edge.width / 2, y: edge.y + edge.height / 2, mapSide };
}

// The route as one list of points for each floor the person walks on
function getRoute(room) {
    if (!getRoomShape(room) || !routePoints[room.building] || !room["path-id"]) return null;
    if (currentLocation) return getLocationRoute(room);

    const lines = routePoints[room.building];
    const type = getRouteType(room);
    const door = getDoor(room);
    const floorNumber = getFloorNumber(room);
    const route = { from: 0 };      // the floor where the walk starts
    let points;

    if (floorNumber === 0) {
        points = [[middleX, lines.start]];
    } else {
        route[0] = [[middleX, lines.start], [middleX, lines.stairsUp], [stairsX, lines.stairsUp]];
        points = [[stairsX, lines.stairsExit], [middleX, lines.stairsExit]];
        if (type.startsWith('hall')) {
            points.push([middleX, lines.opening], [hallX[door.mapSide], lines.opening]);
        }
    }

    const lastX = points[points.length - 1][0];
    if (type === 'many') {
        const x = corridorX[door.mapSide];
        points.push([middleX, lines.corridor], [x, lines.corridor], [x, door.y]);
    } else if (type === 'single') {
        points.push([middleX, lines.corridor], [door.x, lines.corridor]);
    } else if (type === 'hall-office') {
        points.push([lastX, lines.hall], [door.x, lines.hall]);
    } else {
        points.push([lastX, door.y]);
    }
    points.push([door.x, door.y]);
    route[floorNumber] = points;
    return route;
}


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
