//Elenemt declaration
const searchBtn = document.getElementById('searchBtn');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
let matchingRoomsCard = document.getElementById('matchingRooms');
let infoCard = document.getElementById('infoCard');
let textMessage = document.getElementById('textMessage');
let everyPath = document.get
let svgContainer = document.getElementById('svgContainer')

let btn0 = document.getElementById('btn0');
let btn1 = document.getElementById('btn1');

let roomData = [];
fetch('classrooms-data.json').then(response => response.json())
.then(data => {
    console.log('Hiding UI')
    infoCard.style.display = 'none';
    matchingRooms.style.display = 'none';
    svgContainer.style.display = 'none';
    

    roomData = data;
    console.log("room data loaded successfully");})
    .catch(error => console.error("error loading json file", error));

    // Clear search bar input
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    infoCard.style.display = 'none';
    matchingRooms.style.display = 'none';
    svgContainer.style.display = 'none';
    clearHighlights();
  });

  searchBtn.addEventListener('click', () =>{
    const query = searchInput.value.trim().toLowerCase();
    console.log('Search button clicked with query:', query);
    infoCard.style.display = 'none';
    matchingRooms.style.display = 'none';
    search(query);;
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim().toLowerCase();
        infoCard.style.display = 'none';
        matchingRooms.style.display = 'none';
        search(query);
        }
    });

//search function 
function search(inputValue){

    console.log(`----------Searching for room: `, inputValue);
    inputValue = inputValue.toLowerCase().trim();
    const matches = roomData.filter(room => {
        const matchFullCode = room["room-code"].toLowerCase() === inputValue;
        const matchRoomNum = String(room["room-num"]).toLowerCase() === inputValue;
        return  matchFullCode || matchRoomNum;
    });
    console.log('array length: ',matches.length);

    // 2. Handle matches based on array length
    if (matches.length === 1) {
        // Single exact match: display room info & highlight path directly
        console.log('calling displayRoom function');
        displayRoom(matches[0]);
    } else if (matches.length > 1) {
        // Multiple rooms found: show floor selection prompt to the user
        console.log('calling showFloorSelection function');
        showFloorSelection(matches);
    } else {
        // No matches found
        console.log('showing not found message');
        clearHighlights();
        matchingRooms.style.display = 'inline';
        btn0.style.display = 'none';
        btn1.style.display = 'none';
        textMessage.textContent ='No matches found :( \n check carefully the room code';
    }
}

//two matching rooms
function showFloorSelection(matchingRooms) {

    infoCard.style.display = 'none';
    matchingRoomsCard.style.display = 'flex';
    textMessage.textContent='Multiple Rooms Found!, Select which one:';
    console.log('showing multiple rooms message');

    matchingRooms.forEach(room => {
        const floorText = room.floor.toLowerCase();
        
        if (floorText.includes('ground')) {
            btn0.textContent = `${room["room-code"]}`;
            btn0.style.display = 'flex';
            btn0.onclick = () => {
                matchingRoomsCard.style.display = 'none';
                displayRoom(room);
                console.log('calling displayRoom function');
            };
        } else if (floorText.includes('first')) {
            btn1.textContent = `${room["room-code"]}`;
            btn1.style.display = 'flex';
            btn1.onclick = () => {
                matchingRoomsCard.style.display = 'none';
                displayRoom(room);
                console.log('calling displayRoom function');
            };
        }
    });
}

function displayRoom(room){
    infoCard.style.display = 'inline';
    matchingRoomsCard.style.display = 'none';

    //declare elements
    const roomType = document.getElementById('roomType');
    const building = document.getElementById('building');
    const floor = document.getElementById('floor');
    const direction = document.getElementById('roomDirections');
    
    // Use bracket notation ["room-type"] for keys containing hyphens
    roomType.textContent = `Room info: ${room["room-type"] || 'N/A'}, ${room["room-code"] || 'N/A'}`;
    building.textContent = `Building: ${room.building || 'N/A'}`;
    floor.textContent = `Floor: ${room.floor || 'N/A'}`;
    direction.textContent = `direction: ${room.direction || 'N/A'}`;
    displayMap(room);

}

function displayMap(room){
    clearHighlights();

    if (!room) return;
    svgContainer.style.display = 'flex';
    const targetId = room["gf-match-id"].toLowerCase() || room["room-code"].toLowerCase();
    console.log('room svg id: ',targetId);

    // 6. Locate Target SVG Shape
    const targetShape = document.getElementById(targetId);

    if (!targetId) {
    console.warn("No valid SVG ID found for this room object:", room);
    return;
    }

    // 5. Toggle Active Floor Group (Ground vs First Floor)
    const floorText = String(room.floor).toLowerCase();
    const groundFloorGroup = document.getElementById('ground-floor');
    const firstFloorGroup = document.getElementById('1st-floor');

    if (groundFloorGroup && firstFloorGroup) {
    if (floorText.includes('ground')) {
        groundFloorGroup.style.display = 'block';
        firstFloorGroup.style.display = 'none';
        console.log('showing groung floor');
    } else if (floorText.includes('first')) {
        groundFloorGroup.style.display = 'none';
        firstFloorGroup.style.display = 'block';
        console.log('showing 1st floor');
    }
    }

    if (targetShape) {
    // Add CSS blinking green effect
    console.log('blinking room obj green');
    targetShape.classList.add('blink-green');
    targetShape.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    } else {
    console.error(`SVG element with ID "${targetId}" not found in the DOM.`);
    }

    // 7. Show Corresponding Route Path (if available in JSON) 
    const pathId = room["path-id"];
    console.log('path id:', pathId);

    if(pathId){
        const targetGroup = document.getElementById(pathId);
        if (targetGroup) {
            console.log('the shown path:', targetGroup);
            targetGroup.classList.add('active-path');
            } else {
            console.warn(`Path group with ID "${pathId}" not found in SVG.`);
        }
    }
}


//hiding hightlight function
function clearHighlights() {
    // 1. Stop all blinking elements by removing the CSS class 
    document.querySelectorAll('.blink-green').forEach(el => {
        el.classList.remove('blink-green');
    });

    // 3. Hide directional group containers
    document.querySelectorAll('#directions g').forEach(group => {
        group.classList.remove('active-path');
    });
}