// --- CONFIGURATION ---
const GREEN_TIME = 3000;  // 3 Seconds Green
const SAFETY_TIME = 1000; // 1 Second Red-Red buffer

// --- SHARED STATE (The Resource) ---
// This object acts as the synchronization lock
const trafficState = {
    greenDirection: 'VERTICAL', // 'VERTICAL' (NS) or 'HORIZONTAL' (EW)
    isSwitching: false          // True when changing lights (Lock)
};

// --- LOGGING UTILITY ---
function log(msg) {
    const box = document.getElementById('status-log');
    const line = document.createElement('div');
    line.innerText = `[${new Date().toLocaleTimeString()}] ${msg}`;
    box.prepend(line);
}

// --- UTILITY: SLEEP FUNCTION ---
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// --- CONTROLLER: Traffic Light Loop ---
async function startTrafficController() {
    const vLights = document.querySelectorAll('.vertical');
    const hLights = document.querySelectorAll('.horizontal');

    // Helper to change color classes
    const setColors = (elements, colorClass) => {
        elements.forEach(el => {
            el.className = `traffic-light ${el.classList.contains('vertical') ? 'vertical' : 'horizontal'} ${colorClass}`;
        });
    };

    while (true) {
        // 1. VERTICAL GREEN
        trafficState.greenDirection = 'VERTICAL';
        setColors(vLights, 'green-light');
        setColors(hLights, 'red-light');
        log("Direction: NORTH-SOUTH GO");
        
        await wait(GREEN_TIME);

        // 2. SAFETY SWITCH (ALL RED)
        trafficState.isSwitching = true;
        setColors(vLights, 'red-light');
        setColors(hLights, 'red-light');
        
        await wait(SAFETY_TIME);

        // 3. HORIZONTAL GREEN
        trafficState.isSwitching = false;
        trafficState.greenDirection = 'HORIZONTAL';
        setColors(vLights, 'red-light');
        setColors(hLights, 'green-light');
        log("Direction: EAST-WEST GO");

        await wait(GREEN_TIME);

        // 4. SAFETY SWITCH (ALL RED)
        trafficState.isSwitching = true;
        setColors(vLights, 'red-light');
        setColors(hLights, 'red-light');

        await wait(SAFETY_TIME);
        
        trafficState.isSwitching = false;
    }
}

// --- THREAD SIMULATION: The Car ---
async function spawnCar(id) {
    // 50% chance to come from Top (Vertical) or Left (Horizontal)
    const direction = Math.random() > 0.5 ? 'VERTICAL' : 'HORIZONTAL';
    
    // Create Visual Element
    const car = document.createElement('div');
    car.classList.add('car');
    car.innerText = id;
    document.querySelector('.intersection').appendChild(car);

    // Initial Position
    if (direction === 'VERTICAL') {
        car.style.left = '185px';
        car.style.top = '400px'; // Start at bottom
    } else {
        car.style.top = '185px';
        car.style.left = '-30px'; // Start at left
    }

    // STEP 1: Drive to Stop Line
    // We update CSS to move the car
    await new Promise(resolve => {
        setTimeout(() => {
            if (direction === 'VERTICAL') car.style.top = '280px';
            else car.style.left = '110px';
        }, 50);
        setTimeout(resolve, 600); // Wait for movement to finish
    });

    // STEP 2: SYNCHRONIZATION (Wait Loop)
    // This is where the thread blocks if the resource (light) is not available
    while (trafficState.greenDirection !== direction || trafficState.isSwitching) {
        await wait(100); // Check every 100ms
    }

    // STEP 3: Critical Section (Cross intersection)
    await new Promise(resolve => {
        if (direction === 'VERTICAL') car.style.top = '-50px';
        else car.style.left = '450px';
        setTimeout(resolve, 600);
    });

    // Cleanup: Remove car from DOM
    car.remove();
}

// --- START SIMULATION ---
// 1. Start the traffic light controller
startTrafficController();

// 2. Start the car generator (Producer)
let carId = 1;
setInterval(() => {
    spawnCar(carId++);
}, 1500); // New car every 1.5 seconds