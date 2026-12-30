//Element declaration
const searchBtn = document.getElementById('searchBtn');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const suggestionsList = document.getElementById('suggestionsList');
let matchingRoomsCard = document.getElementById('matchingRooms');
let infoCard = document.getElementById('infoCard');
let textMessage = document.getElementById('textMessage');
let svgContainer = document.getElementById('svgContainer');

let btn0 = document.getElementById('btn0');
let btn1 = document.getElementById('btn1');
let retryBtn = document.getElementById('retryBtn');
let copyLinkBtn = document.getElementById('copyLinkBtn');
let floorBtn0 = document.getElementById('floorBtn0');
let floorBtn1 = document.getElementById('floorBtn1');
let nextStepBtn = document.getElementById('nextStepBtn');
let floorBadge = document.getElementById('floorBadge');

const mapSvg = document.getElementById('map-svg');
const roomLabels = document.getElementById('roomLabels');
const routeLayer = document.getElementById('routeLayer');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let roomData = [];
let dataLoaded = false;
let pendingSearch = null;       // a search made before the data was ready
let currentRoom = null;
let currentRoute = null;
let currentFloor = 0;           // 0 = ground floor, 1 = first floor
let showMessage = null;         // writes the current message again when the language changes
let suggestions = [];
let activeSuggestion = -1;


/* ---------- Loading the data ---------- */

function loadRooms() {
    showTextMessage(() => translate('loading'));
    fetch('classrooms-data.json')
    .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
    })
    .then(data => {
        roomData = data;
        dataLoaded = true;
        resetDisplay();
        displayFloor(0);
        if (pendingSearch !== null) search(pendingSearch);
        else displayRoomFromUrl();
        pendingSearch = null;
    })
    .catch(error => {
        console.error('error loading json file', error);
        showTextMessage(() => translate('loadError'));
        retryBtn.style.display = 'block';
    });
}

retryBtn.addEventListener('click', loadRooms);


/* ---------- Search ---------- */

// Clear search bar input
clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    pendingSearch = null;
    savedRoom = null;
    searchInput.focus();
    if (!dataLoaded) return;
    resetDisplay();
    updateUrl(null);
    displayFloor(currentFloor);
    recenterMap();
});

searchBtn.addEventListener('click', () => search(searchInput.value));

searchInput.addEventListener('input', () => showSuggestions(searchInput.value));

searchInput.addEventListener('blur', hideSuggestions);

searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        if (suggestions[activeSuggestion]) selectRoom(suggestions[activeSuggestion]);
        else search(searchInput.value);
    } else if (e.key === 'Escape') {
        hideSuggestions();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && suggestions.length) {
        e.preventDefault();
        const move = e.key === 'ArrowDown' ? 1 : -1;
        const start = activeSuggestion < 0 && move < 0 ? 0 : activeSuggestion;
        setActiveSuggestion((start + move + suggestions.length) % suggestions.length);
    }
});

// "B1-027", "b1 27", "ب1٠٢٧" -> the same short text without spaces or dashes
function normalizeText(text) {
    return String(text)
        .replace(/[٠-٩]/g, digit => digit.charCodeAt(0) - 0x0660)
        .replace(/[۰-۹]/g, digit => digit.charCodeAt(0) - 0x06F0)
        .replace(/ب(?=[\s-]*[01])/g, 'b')
        .toLowerCase()
        .replace(/[\s\-_‐-―]/g, '');
}

// Rooms that are exactly the typed code or number
function findRooms(inputValue) {
    const text = normalizeText(inputValue);
    const fullCode = text.match(/^b?([01])(\d{3})$/) || text.match(/^b([01])(\d{1,2})$/);
    if (fullCode) {
        const code = `b${fullCode[1]}-${fullCode[2].padStart(3, '0')}`;
        const matchFullCode = roomData.filter(room => room["room-code"].toLowerCase() === code);
        if (matchFullCode.length) return matchFullCode;
    }
    const matchRoomNum = text.match(/^b?(\d{1,3})$/);
    if (!matchRoomNum) return [];
    return roomData.filter(room => String(room["room-num"]) === matchRoomNum[1].padStart(3, '0'));
}

//search function
function search(inputValue) {
    hideSuggestions();
    if (!dataLoaded) {
        pendingSearch = inputValue;
        return;
    }

    const query = inputValue.trim();
    const matches = findRooms(query);

    if (matches.length === 1) {
        // Single exact match: display room info & highlight path directly
        selectRoom(matches[0]);
        return;
    }

    resetDisplay();
    updateUrl(null);
    displayFloor(currentFloor);
    if (matches.length > 1) {
        // Multiple rooms found: show floor selection prompt to the user
        showFloorSelection(matches);
    } else {
        // No matches found
        showTextMessage(() => query ? translate('notFound', { query }) : translate('emptySearch'));
        if (query) showSuggestions(query);
    }
}

// Choosing one room from the search, the suggestions or the map
function selectRoom(room) {
    if (pickingLocation) {
        searchInput.blur();
        setRoomLocation(room);
        return;
    }
    searchInput.value = room["room-code"];
    searchInput.blur();
    displayRoom(room);
    updateUrl(room);
}

function showSuggestions(inputValue) {
    const text = normalizeText(inputValue);
    hideSuggestions();
    if (!text || !dataLoaded) return;

    const exact = findRooms(inputValue);
    const others = roomData.filter(room => !exact.includes(room) && (
        normalizeText(room["room-code"]).startsWith(text) ||
        String(room["room-num"]).includes(text) ||
        normalizeText(room["room-type"]).includes(text) ||
        normalizeText(dataTranslations[room["room-type"]] || '').includes(text)
    ));
    suggestions = exact.concat(others).slice(0, 6);

    suggestions.forEach((room, index) => {
        const option = document.createElement('li');
        option.id = `suggestion${index}`;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        const code = document.createElement('strong');
        setText(code, room["room-code"]);
        const details = document.createElement('span');
        details.textContent = [room["room-type"], room.building, room.floor].map(translateData).join(currentLang === 'ar' ? '، ' : ', ');
        option.append(code, details);
        // keep the focus in the input so the list does not close before the click
        option.addEventListener('mousedown', e => e.preventDefault());
        option.addEventListener('click', () => selectRoom(room));
        suggestionsList.append(option);
    });
    suggestionsList.style.display = suggestions.length ? 'block' : 'none';
    searchInput.setAttribute('aria-expanded', String(suggestions.length > 0));
}

function setActiveSuggestion(index) {
    activeSuggestion = index;
    [...suggestionsList.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === index)));
    searchInput.setAttribute('aria-activedescendant', `suggestion${index}`);
}

function hideSuggestions() {
    suggestions = [];
    activeSuggestion = -1;
    suggestionsList.replaceChildren();
    suggestionsList.style.display = 'none';
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
}


/* ---------- Room link (?room=B1-027) ---------- */

function getRoomLink(room) {
    const link = new URL(window.location.href);
    link.hash = '';
    if (room) link.searchParams.set('room', room["room-code"]);
    else link.searchParams.delete('room');
    return link.href;
}

function updateUrl(room) {
    const link = getRoomLink(room);
    if (link !== window.location.href) history.pushState(null, '', link);
}

function displayRoomFromUrl() {
    const code = new URL(window.location.href).searchParams.get('room');
    const matches = code ? findRooms(code) : [];
    if (matches.length === 1) {
        searchInput.value = matches[0]["room-code"];
        displayRoom(matches[0]);
        return;
    }
    searchInput.value = code || '';
    resetDisplay();
    displayFloor(0);
    recenterMap();
    if (matches.length > 1) showFloorSelection(matches);
    else if (code) showTextMessage(() => translate('notFound', { query: code }));
}

window.addEventListener('popstate', () => {
    if (dataLoaded) displayRoomFromUrl();
});

copyLinkBtn.addEventListener('click', async () => {
    const link = getRoomLink(currentRoom);
    try {
        await navigator.clipboard.writeText(link);
        copyLinkBtn.textContent = translate('copied');
    } catch (error) {
        copyLinkBtn.textContent = translate('copyFailed', { link });
    }
});


/* ---------- Cards ---------- */

// Hide every old result before showing a new one
function resetDisplay() {
    infoCard.style.display = 'none';
    matchingRoomsCard.style.display = 'none';
    btn0.style.display = 'none';
    btn1.style.display = 'none';
    retryBtn.style.display = 'none';
    showMessage = null;
    currentRoom = null;
    currentRoute = null;
    hideSuggestions();
    clearHighlights();
}

// getMessage is a function, so the message can be written again in the other language
function showTextMessage(getMessage) {
    resetDisplay();
    showMessage = () => setText(textMessage, getMessage());
    showMessage();
    matchingRoomsCard.style.display = 'flex';
}

//two matching rooms
function showFloorSelection(matchingRooms) {
    showTextMessage(() => translate('multipleRooms'));

    const writeText = showMessage;
    showMessage = () => {
        writeText();
        matchingRooms.forEach(room => {
            const floorBtn = getFloorNumber(room) === 0 ? btn0 : btn1;
            setText(floorBtn, `${room["room-code"]} ${translateData(room.floor)}`);
            floorBtn.style.display = 'block';
            floorBtn.onclick = () => selectRoom(room);
        });
    };
    showMessage();
}

function getFloorNumber(room) {
    const floorText = String(room.floor).toLowerCase();
    return floorText.includes('ground') ? 0 : 1;
}

function displayRoom(room) {
    resetDisplay();
    currentRoom = room;
    currentRoute = getRoute(room);
    writeRoomInfo(room);
    infoCard.style.display = 'block';
    displayMap(room);
}

function writeRoomInfo(room) {
    //declare elements
    const roomType = document.getElementById('roomType');
    const building = document.getElementById('building');
    const floor = document.getElementById('floor');
    const direction = document.getElementById('roomDirections');

    // Use bracket notation ["room-type"] for keys containing hyphens
    setText(roomType, `${room["room-code"]} ${translateData(room["room-type"])}`);
    building.textContent = `${translate('building')}: ${translateData(room.building)}`;
    floor.textContent = `${translate('floor')}: ${translateData(room.floor)}`;
    direction.replaceChildren(...getDirections(room).map(text => {
        const step = document.createElement('li');
        setText(step, text);
        return step;
    }));
    copyLinkBtn.textContent = translate('copyLinkBtn');
}


/* ---------- Routes ----------
   All the numbers are positions on the map (the svg viewBox).
   They follow the middle of the paths drawn in the "directions" group. */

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
    for (let element = path; element !== mapSvg; element = element.parentNode) {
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
    const neighbors = roomData.filter(other =>
        other["path-id"] === room["path-id"] && other.location === room.location);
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


/* ---------- Drawing on the map ---------- */

function createSvgElement(name, attributes, parent) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    parent.append(element);
    return element;
}

function displayMap(room) {
    clearHighlights();
    if (!room) return;

    // Start from the first part of the route, on the floor where the person is
    displayFloor(currentRoute ? currentRoute.from : getFloorNumber(room));
    recenterMap();
}

// Toggle Active Floor Group (Ground vs First Floor)
function displayFloor(floorNumber) {
    const groundFloorGroup = document.getElementById('ground-floor');
    const firstFloorGroup = document.getElementById('1st-floor');

    currentFloor = floorNumber;
    groundFloorGroup.style.display = floorNumber === 0 ? 'block' : 'none';
    firstFloorGroup.style.display = floorNumber === 1 ? 'block' : 'none';
    floorBtn0.setAttribute('aria-pressed', String(floorNumber === 0));
    floorBtn1.setAttribute('aria-pressed', String(floorNumber === 1));

    // Every floor has its own colors (see styling.css) and its name on the map
    svgContainer.classList.toggle('first-floor-map', floorNumber === 1);
    floorBadge.dataset.text = `floor${floorNumber}`;
    floorBadge.textContent = translate(floorBadge.dataset.text);

    clearHighlights();
    writeRoomLabels();
    if (currentRoom) {
        if (getFloorNumber(currentRoom) === floorNumber) {
            const targetShape = getRoomShape(currentRoom);
            if (targetShape) targetShape.classList.add('blink-green');
        }
        displayRoute();
    } else if (currentLocation && currentLocation.floor === floorNumber) {
        // No room yet: show only where the person is
        const { x, y } = currentLocation;
        createSvgElement('circle', { cx: x, cy: y, r: 16, class: 'start-point' }, routeLayer);
        writeRouteLabel(translate('you'), x + 28, y, 'start');
    }
}

// Write the code of every room on the shown floor
function writeRoomLabels() {
    roomLabels.replaceChildren();
    document.querySelectorAll('.rooms g[id^="b1-"]').forEach(shape => {
        shape.style.display = 'none';
    });
    roomData.filter(room => getFloorNumber(room) === currentFloor).forEach(room => {
        const shape = getRoomShape(room);
        if (!shape) return;
        shape.style.display = 'inline';
        const box = getBox(getShapePoints(shape));
        createSvgElement('text', {
            x: box.x + box.width / 2,
            y: box.y + box.height / 2,
            class: box.width < 100 ? 'room-label small-label' : 'room-label'
        }, roomLabels).textContent = room["room-code"];
    });

    // The names of the areas
    ['labs', 'classes', 'center'].forEach(area => {
        document.querySelector(`#${area}-lable text`).textContent = translate(`${area}Lable`);
    });
}

function displayRoute() {
    const points = currentRoute && currentRoute[currentFloor];
    const isStartFloor = currentRoute && currentRoute.from === currentFloor;
    const usesStairs = currentRoute && currentRoute[0] && currentRoute[1];
    nextStepBtn.style.display = usesStairs && isStartFloor ? 'block' : 'none';
    nextStepBtn.dataset.text = currentFloor === 0 ? 'nextStepBtn' : 'nextStepDownBtn';
    nextStepBtn.textContent = translate(nextStepBtn.dataset.text);

    if (points) {
        if (points.length > 1) {
            const d = 'M' + points.map(point => point.join(',')).join('L');
            createSvgElement('path', { d, class: 'route-border' }, routeLayer);
            createSvgElement('path', { d, class: 'route-line', pathLength: 1, 'marker-end': 'url(#routeArrow)' }, routeLayer);
        }

        const [x, y] = points[0];
        createSvgElement('circle', { cx: x, cy: y, r: 16, class: 'start-point' }, routeLayer);
        // the stairs label goes to the left of the point, away from the route
        if (isStartFloor) writeRouteLabel(translate(currentLocation ? 'you' : 'start'), x + 28, y, 'start');
        else writeRouteLabel(translate('stairs'), x - 28, y, 'end');
        if (usesStairs && isStartFloor) {
            const [endX, endY] = points[points.length - 1];
            writeRouteLabel(translate('stairs'), endX - 28, endY, 'end');
        }
        return;
    }

    // Fallback: the path drawn in the svg
    const pathId = currentRoom["path-id"];
    const targetGroup = !currentRoute && pathId ? document.getElementById(pathId) : null;
    if (targetGroup && getFloorNumber(currentRoom) === currentFloor) targetGroup.classList.add('active-path');
}

function writeRouteLabel(text, x, y, anchor) {
    createSvgElement('text', { x, y, class: 'route-label', 'text-anchor': anchor }, routeLayer).textContent = text;
}

//hiding hightlight function
function clearHighlights() {
    // 1. Stop all blinking elements by removing the CSS class
    document.querySelectorAll('.blink-green').forEach(el => {
        el.classList.remove('blink-green');
    });

    // 2. Hide directional group containers
    document.querySelectorAll('#directions g').forEach(group => {
        group.classList.remove('active-path');
    });

    // 3. Remove the drawn route
    routeLayer.replaceChildren();
    nextStepBtn.style.display = 'none';
}

function changeFloor(floorNumber) {
    displayFloor(floorNumber);
    if (currentRoute && currentRoute[floorNumber]) recenterMap();
}

floorBtn0.addEventListener('click', () => changeFloor(0));
floorBtn1.addEventListener('click', () => changeFloor(1));
nextStepBtn.addEventListener('click', () => changeFloor(1 - currentFloor));


/* ---------- Moving the map ----------
   mapView is the visible part of the map. Its shape always matches the container. */

const mapBounds = { x: -40, y: 140, width: 1200, height: 3350 };
const minViewWidth = 220;
let mapView = { x: 0, y: 1500, width: 1000 };
let mapFrame = 0;               // the waiting drawing frame
let mapCentered = true;         // false after the person moves the map
let moveFrame = 0;              // the running animation (glide or slide)

function getMapSize() {
    return { width: svgContainer.clientWidth || 1, height: svgContainer.clientHeight || 1 };
}

// Keep the zoom between the limits, and keep the map inside the container
function limitView(view) {
    const size = getMapSize();
    const ratio = size.height / size.width;
    const maxWidth = Math.max(mapBounds.width, mapBounds.height / ratio) * 1.05;
    const width = Math.min(Math.max(view.width, minViewWidth), maxWidth);
    const height = width * ratio;
    const limit = (value, length, start, total) => length >= total
        ? start + (total - length) / 2
        : Math.min(Math.max(value, start), start + total - length);
    return {
        x: limit(view.x, width, mapBounds.x, mapBounds.width),
        y: limit(view.y, height, mapBounds.y, mapBounds.height),
        width
    };
}

function setMapView(view) {
    mapView = limitView(view);
    if (mapFrame) return;
    mapFrame = requestAnimationFrame(() => {
        mapFrame = 0;
        const size = getMapSize();
        mapSvg.setAttribute('viewBox', `${mapView.x} ${mapView.y} ${mapView.width} ${mapView.width * size.height / size.width}`);
    });
}

function stopMoving() {
    cancelAnimationFrame(moveFrame);
}

// Move smoothly to another view
function slideMap(view) {
    stopMoving();
    mapCentered = false;
    const from = { ...mapView };
    const to = limitView(view);
    if (reducedMotion.matches) {
        setMapView(to);
        return;
    }
    const startTime = performance.now();
    const step = time => {
        const progress = Math.min(Math.max((time - startTime) / 450, 0), 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        setMapView({
            x: from.x + (to.x - from.x) * ease,
            y: from.y + (to.y - from.y) * ease,
            width: from.width + (to.width - from.width) * ease
        });
        if (progress < 1) moveFrame = requestAnimationFrame(step);
    };
    moveFrame = requestAnimationFrame(step);
}

// The view after zooming, with the point under the finger staying in its place
function getZoomedView(scale, clientX, clientY) {
    const box = svgContainer.getBoundingClientRect();
    const partX = (clientX - box.left) / box.width;
    const partY = (clientY - box.top) / box.height;
    const ratio = box.height / box.width;
    const width = limitView({ ...mapView, width: mapView.width / scale }).width;
    return {
        x: mapView.x + (mapView.width - width) * partX,
        y: mapView.y + (mapView.width - width) * ratio * partY,
        width
    };
}

function zoomMap(scale) {
    const box = svgContainer.getBoundingClientRect();
    slideMap(getZoomedView(scale, box.left + box.width / 2, box.top + box.height / 2));
}

// The view with the whole route on this floor, or the central area when no room is selected
function getCenteredView() {
    const size = getMapSize();
    const ratio = size.height / size.width;
    const points = currentRoute && currentRoute[currentFloor];
    if (!points) {
        const width = Math.max(1000, 1250 / ratio);
        return { x: 500 - width / 2, y: 1770 - width * ratio / 2, width };
    }
    const corners = points.map(([x, y]) => ({ x, y }));
    if (getFloorNumber(currentRoom) === currentFloor) corners.push(...getShapePoints(getRoomShape(currentRoom)));
    // the stairs label is written on the left of the stairs point
    const stairsPoint = points.find(([x]) => x === stairsX);
    if (stairsPoint) corners.push({ x: stairsX - 100, y: stairsPoint[1] });
    const box = getBox(corners);

    // Keep the route away from the floor name at the top, and the buttons on the right and at the bottom
    const topPart = 36 / size.height;
    const freeWidth = 1 - 60 / size.width;
    const freeHeight = 1 - topPart - (nextStepBtn.style.display === 'none' ? 0 : 70) / size.height;
    const space = 60;
    const width = Math.max((box.width + space * 2) / freeWidth, (box.height + space * 2) / (ratio * freeHeight), 450);
    return {
        x: box.x + box.width / 2 - width * freeWidth / 2,
        y: box.y + box.height / 2 - width * ratio * (topPart + freeHeight / 2),
        width
    };
}

function recenterMap() {
    slideMap(getCenteredView());
    mapCentered = true;
}

document.getElementById('zoomInBtn').addEventListener('click', () => zoomMap(1.6));
document.getElementById('zoomOutBtn').addEventListener('click', () => zoomMap(1 / 1.6));
document.getElementById('recenterBtn').addEventListener('click', recenterMap);

// Fingers and mouse
const pointers = new Map();
let dragged = false;            // a drag or a pinch is never a tap
let tapStart = null;
let lastTap = null;
let tapTimer = 0;
let speed = { x: 0, y: 0, time: 0 };

svgContainer.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    stopMoving();
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    svgContainer.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
        dragged = false;
        tapStart = { x: e.clientX, y: e.clientY, shape: e.target.closest('.rooms g[id^="b1-"]') };
    } else {
        dragged = true;
    }
    speed = { x: 0, y: 0, time: e.timeStamp };
});

svgContainer.addEventListener('pointermove', (e) => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    // small shakes of the finger still count as a tap
    if (!dragged && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) < 8) return;
    dragged = true;
    mapCentered = false;

    const others = [...pointers].filter(([id]) => id !== e.pointerId).map(([, point]) => point);
    const now = { x: e.clientX, y: e.clientY };
    pointers.set(e.pointerId, now);

    let moveX = now.x - old.x, moveY = now.y - old.y;
    if (others.length) {
        // Pinch: zoom around the middle of the two fingers, and move with it
        const other = others[0];
        const oldDistance = Math.hypot(old.x - other.x, old.y - other.y);
        const newDistance = Math.hypot(now.x - other.x, now.y - other.y);
        if (oldDistance > 10 && newDistance > 10) {
            setMapView(getZoomedView(newDistance / oldDistance, (old.x + other.x) / 2, (old.y + other.y) / 2));
        }
        moveX /= 2;
        moveY /= 2;
    }

    const unit = mapView.width / getMapSize().width;
    setMapView({ ...mapView, x: mapView.x - moveX * unit, y: mapView.y - moveY * unit });

    const time = Math.max(e.timeStamp - speed.time, 1);
    const weight = Math.min(time / 50, 1);
    speed = {
        x: speed.x * (1 - weight) + (moveX / time) * weight,
        y: speed.y * (1 - weight) + (moveY / time) * weight,
        time: e.timeStamp
    };
});

function releasePointer(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) {
        speed = { x: 0, y: 0, time: e.timeStamp };
        return;
    }
    if (e.type === 'pointercancel') return;
    if (!dragged) tapMap(e);
    else if (e.timeStamp - speed.time < 80) glideMap();
}
svgContainer.addEventListener('pointerup', releasePointer);
svgContainer.addEventListener('pointercancel', releasePointer);

// Keep moving a little after the finger is released
function glideMap() {
    if (reducedMotion.matches || Math.hypot(speed.x, speed.y) < 0.1) return;
    let lastTime = performance.now();
    const step = time => {
        const passed = Math.min(Math.max(time - lastTime, 0), 50);
        lastTime = time;
        const unit = mapView.width / getMapSize().width;
        setMapView({ ...mapView, x: mapView.x - speed.x * passed * unit, y: mapView.y - speed.y * passed * unit });
        const slow = Math.exp(-passed / 280);
        speed.x *= slow;
        speed.y *= slow;
        if (Math.hypot(speed.x, speed.y) > 0.02) moveFrame = requestAnimationFrame(step);
    };
    moveFrame = requestAnimationFrame(step);
}

// One tap selects a room, two fast taps zoom in
function tapMap(e) {
    clearTimeout(tapTimer);
    if (lastTap && e.timeStamp - lastTap.time < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40) {
        lastTap = null;
        slideMap(getZoomedView(2, e.clientX, e.clientY));
        return;
    }
    lastTap = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    const shape = tapStart.shape;
    tapTimer = setTimeout(() => {
        if (!shape) {
            if (pickingLocation) setPointLocation(e.clientX, e.clientY);
            return;
        }
        const room = roomData.find(item => getFloorNumber(item) === currentFloor && getRoomShape(item) === shape);
        if (room) selectRoom(room);
    }, 300);
}

svgContainer.addEventListener('wheel', (e) => {
    const view = getZoomedView(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    // at the zoom limit the page scrolls as usual
    if (Math.abs(view.width - mapView.width) < 0.01) return;
    e.preventDefault();
    stopMoving();
    mapCentered = false;
    setMapView(view);
}, { passive: false });

svgContainer.addEventListener('keydown', (e) => {
    if (e.target !== svgContainer || e.ctrlKey || e.metaKey || e.altKey) return;
    const move = mapView.width * 0.2;
    const keys = {
        ArrowLeft: () => slideMap({ ...mapView, x: mapView.x - move }),
        ArrowRight: () => slideMap({ ...mapView, x: mapView.x + move }),
        ArrowUp: () => slideMap({ ...mapView, y: mapView.y - move }),
        ArrowDown: () => slideMap({ ...mapView, y: mapView.y + move }),
        '+': () => zoomMap(1.6),
        '=': () => zoomMap(1.6),
        '-': () => zoomMap(1 / 1.6)
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
});

// Rotating the phone or resizing the window: a map moved by the person stays where it is
let oldMapSize = getMapSize();
new ResizeObserver(() => {
    const size = getMapSize();
    if (size.width === oldMapSize.width && size.height === oldMapSize.height) return;
    const oldRatio = oldMapSize.height / oldMapSize.width;
    oldMapSize = size;
    if (mapCentered) {
        stopMoving();
        setMapView(getCenteredView());
    } else {
        setMapView({ ...mapView, y: mapView.y + mapView.width * (oldRatio - size.height / size.width) / 2 });
    }
}).observe(svgContainer);


/* ---------- Language ---------- */

document.addEventListener('langChanged', () => {
    if (showMessage) showMessage();
    if (currentRoom) writeRoomInfo(currentRoom);
    hideSuggestions();
    writeLocation();
    displayFloor(currentFloor);
});

writeLocation();
loadRooms();
