/* Choosing the location of the user on the map.
   The route from it is made in path.js, and its steps are written in directions.js. */

const locationBtn = document.getElementById('locationBtn');
const clearLocationBtn = document.getElementById('clearLocationBtn');
const locationText = document.getElementById('locationText');
const mapHint = document.getElementById('mapHint');

let currentLocation = null;     // { floor, x, y, room }, the room only when a room was chosen
let pickingLocation = false;    // true while the next tap on the map sets the location
let savedRoom = null;           // the searched room, kept while the location is being picked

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
    const place = rotatePoint({ x: mapView.x + (clientX - box.left) * unit, y: mapView.y + (clientY - box.top) * unit }, -mapAngle);
    const point = getNearestPoint(currentFloor, place.x, place.y);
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
