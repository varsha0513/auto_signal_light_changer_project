// Check authentication on dashboard
function checkDashboardAuth() {
    const currentUser = localStorage.getItem('currentUser');
    
    if (!currentUser) {
        window.location.href = 'index.html';
        return null;
    }
    
    return JSON.parse(currentUser);
}

// Display user information
function displayUserInfo(user) {
    document.getElementById('userName').textContent = user.fullName;
    document.getElementById('userRole').textContent = user.role;
    document.getElementById('welcomeName').textContent = user.fullName;
    document.getElementById('welcomeRole').textContent = user.role;
    
    // Format and display login time
    const loginDate = new Date(user.loginTime);
    const formattedTime = loginDate.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    document.getElementById('loginTime').textContent = formattedTime;
    
    // Show appropriate dashboard based on role
    if (user.role === 'Controller') {
        document.getElementById('controllerDashboard').style.display = 'block';
        initializeControllerDashboard();
    } else if (user.role === 'Admin') {
        document.getElementById('adminDashboard').style.display = 'block';
    }
}

// Initialize controller dashboard with video feeds
function initializeControllerDashboard() {
    // Setup video feeds
    setupVideoFeeds();
    
    // Fetch real-time detection data (includes emergency detection)
    simulateTrafficData();
    
    // Start adaptive traffic light system
    startAdaptiveTrafficLightSystem();
}

// Setup video feeds
function setupVideoFeeds() {
    const videos = document.querySelectorAll('.video-feed');
    
    videos.forEach(function(video) {
        // Ensure videos play properly
        video.play().catch(function(error) {
            console.log('Video autoplay prevented:', error);
        });
        
        // Add error handling
        video.addEventListener('error', function(e) {
            console.error('Video loading error:', e);
        });
    });
}

// Fetch real-time vehicle detection data from backend
function fetchDetectionData() {
    fetch('http://localhost:5000/api/detections')
        .then(function(response) {
            return response.json();
        })
        .then(function(data) {
            // Update Lane 1
            if (data.lane1) {
                document.getElementById('count1').textContent = data.lane1.vehicles;
                document.getElementById('people1').textContent = data.lane1.people;
                updateTrafficStatus('status1', data.lane1.vehicles);
                updateVehicleBreakdown('lane1', data.lane1);
                
                // Update lane data for traffic light system
                laneData.lane1 = {
                    priority: data.lane1.priority || 0,
                    people: data.lane1.people || 0,
                    vehicles: data.lane1.vehicles || 0,
                    emergency: data.lane1.emergency || false
                };
            }
            
            // Update Lane 2
            if (data.lane2) {
                document.getElementById('count2').textContent = data.lane2.vehicles;
                document.getElementById('people2').textContent = data.lane2.people;
                updateTrafficStatus('status2', data.lane2.vehicles);
                updateVehicleBreakdown('lane2', data.lane2);
                
                laneData.lane2 = {
                    priority: data.lane2.priority || 0,
                    people: data.lane2.people || 0,
                    vehicles: data.lane2.vehicles || 0,
                    emergency: data.lane2.emergency || false
                };
            }
            
            // Update Lane 3
            if (data.lane3) {
                document.getElementById('count3').textContent = data.lane3.vehicles;
                document.getElementById('people3').textContent = data.lane3.people;
                updateTrafficStatus('status3', data.lane3.vehicles);
                updateVehicleBreakdown('lane3', data.lane3);
                
                laneData.lane3 = {
                    priority: data.lane3.priority || 0,
                    people: data.lane3.people || 0,
                    vehicles: data.lane3.vehicles || 0,
                    emergency: data.lane3.emergency || false
                };
            }
            
            // Update total vehicles and people
            const totalVehicles = (data.lane1?.vehicles || 0) + 
                                 (data.lane2?.vehicles || 0) + 
                                 (data.lane3?.vehicles || 0);
            const totalPeople = (data.lane1?.people || 0) + 
                               (data.lane2?.people || 0) + 
                               (data.lane3?.people || 0);
            
            document.getElementById('totalVehicles').textContent = totalVehicles;
            document.getElementById('totalPeople').textContent = totalPeople;
        })
        .catch(function(error) {
            console.log('Detection service not available, using default mode');
        });
}

// Update vehicle type breakdown display
function updateVehicleBreakdown(laneId, data) {
    const statusElement = document.getElementById('status' + laneId.replace('lane', ''));
    let breakdown = [];
    
    // Show EMERGENCY alert if detected (HIGHEST PRIORITY)
    if (data.emergency) {
        breakdown.push('🚨 EMERGENCY VEHICLE');
    }
    
    // Show people count prominently (high priority)
    if (data.people > 0) breakdown.push('👥 ' + data.people + ' people');
    if (data.cars > 0) breakdown.push(data.cars + ' 🚗');
    if (data.buses > 0) breakdown.push(data.buses + ' 🚌');
    if (data.trucks > 0) breakdown.push(data.trucks + ' 🚛');
    if (data.bikes > 0) breakdown.push(data.bikes + ' 🏍️');
    
    if (breakdown.length > 0) {
        statusElement.innerHTML = breakdown.join(' | ');
        // Red background for emergency
        if (data.emergency) {
            statusElement.style.background = 'rgba(239, 68, 68, 0.9)';
            statusElement.style.fontWeight = 'bold';
            statusElement.style.animation = 'pulse 1s infinite';
        } else {
            statusElement.style.background = 'rgba(102, 126, 234, 0.8)';
            statusElement.style.fontWeight = 'normal';
            statusElement.style.animation = 'none';
        }
    } else {
        statusElement.innerHTML = 'No vehicles detected';
        statusElement.style.background = 'rgba(102, 126, 234, 0.8)';
    }
}

// Simulate traffic data updates (fetches real data from backend)
function simulateTrafficData() {
    setInterval(function() {
        // Fetch real detection data from backend
        fetchDetectionData();
    }, 2000);
}

// Update traffic status based on vehicle count
function updateTrafficStatus(statusId, count) {
    const statusElement = document.getElementById(statusId);
    if (count < 10) {
        statusElement.textContent = 'Light Traffic';
        statusElement.style.background = 'rgba(34, 197, 94, 0.8)';
    } else if (count < 18) {
        statusElement.textContent = 'Moderate Traffic';
        statusElement.style.background = 'rgba(251, 191, 36, 0.8)';
    } else {
        statusElement.textContent = 'Heavy Traffic';
        statusElement.style.background = 'rgba(239, 68, 68, 0.8)';
    }
}

// Simulate traffic light cycling
function startTrafficLightSimulation() {
    let currentLane = 2; // Start with lane 2 green
    
    function cycleLights() {
        // Turn all lights red
        for (let i = 1; i <= 3; i++) {
            document.getElementById('light' + i + '-red').classList.remove('active');
            document.getElementById('light' + i + '-yellow').classList.remove('active');
            document.getElementById('light' + i + '-green').classList.remove('active');
        }
        
        // Turn current lane green
        document.getElementById('light' + currentLane + '-green').classList.add('active');
        
        // Turn other lanes red
        for (let i = 1; i <= 3; i++) {
            if (i !== currentLane) {
                document.getElementById('light' + i + '-red').classList.add('active');
            }
        }
        
        // Update timers
        let timeRemaining = 45;
        const timerInterval = setInterval(function() {
            document.getElementById('timer' + currentLane).textContent = timeRemaining + 's';
            
            // Update other lane timers
            for (let i = 1; i <= 3; i++) {
                if (i !== currentLane) {
                    document.getElementById('timer' + i).textContent = (timeRemaining + 15) + 's';
                }
            }
            
            timeRemaining--;
            
            if (timeRemaining < 0) {
                clearInterval(timerInterval);
                
                // Yellow light phase
                document.getElementById('light' + currentLane + '-green').classList.remove('active');
                document.getElementById('light' + currentLane + '-yellow').classList.add('active');
                
                setTimeout(function() {
                    document.getElementById('light' + currentLane + '-yellow').classList.remove('active');
                    document.getElementById('light' + currentLane + '-red').classList.add('active');
                    
                    // Move to next lane
                    currentLane = (currentLane % 3) + 1;
                    cycleLights();
                }, 3000);
            }
        }, 1000);
    }
    
    cycleLights();
}

// Adaptive traffic light system with people priority first, then vehicles
var currentGreenLane = 2;
var currentTimer = null;
var greenLaneStartTime = Date.now();
var minimumGreenDuration = 15000; // 15 seconds minimum in milliseconds
var maximumWaitTime = 60000; // 60 seconds maximum wait time (starvation prevention)
var laneData = {
    lane1: { priority: 0, people: 0, vehicles: 0, emergency: false },
    lane2: { priority: 0, people: 0, vehicles: 0, emergency: false },
    lane3: { priority: 0, people: 0, vehicles: 0, emergency: false }
};
// Track when each lane last had green light (for starvation prevention)
var laneLastGreenTime = {
    lane1: Date.now(),
    lane2: Date.now(),
    lane3: Date.now()
};

function startAdaptiveTrafficLightSystem() {
    // Check for priority changes every 2 seconds
    setInterval(function() {
        checkAndSwitchLights();
    }, 2000);
    
    // Initialize with lane 2 green
    switchToLane(2, 45);
}

function checkAndSwitchLights() {
    // Calculate time elapsed since current lane turned green
    const elapsedTime = Date.now() - greenLaneStartTime;
    
    // EMERGENCY VEHICLE CHECK - ABSOLUTE HIGHEST PRIORITY (ALWAYS CHECKED FIRST)
    // If current lane has emergency vehicle, keep it green - DO NOT SWITCH
    const currentLaneKey = 'lane' + currentGreenLane;
    if (laneData[currentLaneKey].emergency === true) {
        console.log('🚨 EMERGENCY VEHICLE in current lane ' + currentGreenLane + ' - Keeping GREEN');
        return; // Stay green as long as emergency vehicle is present
    }
    
    // Check if any OTHER lane has emergency vehicle - must switch within 5 seconds
    for (let i = 1; i <= 3; i++) {
        if (i === currentGreenLane) continue;
        
        const laneKey = 'lane' + i;
        if (laneData[laneKey].emergency === true) {
            console.log('🚨 EMERGENCY VEHICLE DETECTED in lane ' + i + ' - Switching within 5 seconds!');
            // If current lane has been green for at least 5 seconds, switch immediately
            if (elapsedTime >= 5000) {
                switchToLane(i, 60); // Give emergency lane 60 seconds
                return;
            }
            // Otherwise wait until 5 seconds minimum is reached, then switch
            else {
                const remainingTime = 5000 - elapsedTime;
                console.log('Waiting ' + Math.ceil(remainingTime/1000) + ' more seconds before emergency switch');
                setTimeout(() => {
                    if (laneData[laneKey].emergency === true) {
                        switchToLane(i, 60); // Give emergency lane 60 seconds
                    }
                }, remainingTime);
                return;
            }
        }
    }
    
    // Only allow switching after minimum 15 seconds duration has passed (for non-emergency)
    if (elapsedTime < minimumGreenDuration) {
        return; // Don't switch yet
    }
    
    // STARVATION PREVENTION: Check if any lane has been waiting too long
    let starvedLane = null;
    let maxWaitTime = 0;
    
    for (let i = 1; i <= 3; i++) {
        if (i === currentGreenLane) continue;
        
        const waitTime = Date.now() - laneLastGreenTime['lane' + i];
        if (waitTime > maximumWaitTime && waitTime > maxWaitTime) {
            starvedLane = i;
            maxWaitTime = waitTime;
        }
    }
    
    // Force switch to starved lane if any
    if (starvedLane !== null) {
        console.log('⚠️ STARVATION PREVENTION: Switching to lane ' + starvedLane + ' (waited ' + Math.round(maxWaitTime/1000) + 's)');
        switchToLane(starvedLane, 45);
        return;
    }
    
    // Priority logic: After Emergency and Starvation, prioritize by number of vehicles
    // Find lane with highest vehicle count
    let highestPriority = 0;
    let priorityLane = currentGreenLane;
    let maxVehicles = laneData['lane' + currentGreenLane].vehicles;
    
    for (let i = 1; i <= 3; i++) {
        if (i === currentGreenLane) continue;
        
        const laneKey = 'lane' + i;
        const laneVehicles = laneData[laneKey].vehicles;
        
        // Priority: Number of vehicles (main factor)
        if (laneVehicles > maxVehicles) {
            maxVehicles = laneVehicles;
            priorityLane = i;
            highestPriority = laneVehicles;
        }
    }
    
    // Calculate current lane priority (based on vehicles only)
    const currentVehicles = laneData['lane' + currentGreenLane].vehicles;
    const currentPriority = currentVehicles;
    
    // Switch if another lane has significantly more vehicles
    // Need at least 30% more priority to switch
    if (highestPriority > currentPriority * 1.3 && priorityLane !== currentGreenLane) {
        console.log('Switching to lane ' + priorityLane + ' - Vehicles: ' + maxVehicles);
        switchToLane(priorityLane, 45);
    }
}

function switchToLane(laneNumber, duration) {
    // Clear existing timer
    if (currentTimer) {
        clearInterval(currentTimer);
    }
    
    // Update last green time for the lane that's getting green
    laneLastGreenTime['lane' + laneNumber] = Date.now();
    
    // Yellow light for current lane first
    if (currentGreenLane !== laneNumber) {
        document.getElementById('light' + currentGreenLane + '-green').classList.remove('active');
        document.getElementById('light' + currentGreenLane + '-yellow').classList.add('active');
        
        setTimeout(function() {
            // Turn current lane red
            document.getElementById('light' + currentGreenLane + '-yellow').classList.remove('active');
            document.getElementById('light' + currentGreenLane + '-red').classList.add('active');
            
            // Turn all other lanes red first
            for (let i = 1; i <= 3; i++) {
                if (i !== laneNumber) {
                    document.getElementById('light' + i + '-red').classList.add('active');
                    document.getElementById('light' + i + '-yellow').classList.remove('active');
                    document.getElementById('light' + i + '-green').classList.remove('active');
                }
            }
            
            // Turn new lane green
            document.getElementById('light' + laneNumber + '-red').classList.remove('active');
            document.getElementById('light' + laneNumber + '-yellow').classList.remove('active');
            document.getElementById('light' + laneNumber + '-green').classList.add('active');
            
            currentGreenLane = laneNumber;
            greenLaneStartTime = Date.now(); // Reset the timer
            startTimer(duration);
        }, 3000); // 3 second yellow light
    } else {
        greenLaneStartTime = Date.now(); // Reset the timer
        startTimer(duration);
    }
}

function startTimer(duration) {
    let timeRemaining = duration;
    
    // Update timer display immediately
    document.getElementById('timer' + currentGreenLane).textContent = timeRemaining + 's';
    for (let i = 1; i <= 3; i++) {
        if (i !== currentGreenLane) {
            document.getElementById('timer' + i).textContent = timeRemaining + 's';
        }
    }
    
    currentTimer = setInterval(function() {
        // Calculate actual time remaining based on elapsed time
        const elapsedTime = Date.now() - greenLaneStartTime;
        const actualTimeRemaining = Math.max(0, Math.ceil((minimumGreenDuration - elapsedTime) / 1000));
        
        // Always display the correct time remaining
        const displayTime = Math.max(actualTimeRemaining, timeRemaining);
        
        // Update display
        document.getElementById('timer' + currentGreenLane).textContent = displayTime + 's';
        
        // Update other lane timers
        for (let i = 1; i <= 3; i++) {
            if (i !== currentGreenLane) {
                document.getElementById('timer' + i).textContent = displayTime + 's';
            }
        }
        
        timeRemaining--;
        
        // Only switch when both countdown and minimum duration are complete
        if (timeRemaining <= 0 && actualTimeRemaining <= 0) {
            clearInterval(currentTimer);
            
            // Move to next lane with highest priority (people first, then vehicles)
            let nextLane = (currentGreenLane % 3) + 1;
            let maxPeople = 0;
            let maxVehicles = 0;
            
            // Find lane with most people, or if equal, most vehicles
            for (let i = 1; i <= 3; i++) {
                if (i !== currentGreenLane) {
                    const laneKey = 'lane' + i;
                    if (laneData[laneKey].people > maxPeople) {
                        maxPeople = laneData[laneKey].people;
                        maxVehicles = laneData[laneKey].vehicles;
                        nextLane = i;
                    } else if (laneData[laneKey].people === maxPeople && 
                              laneData[laneKey].vehicles > maxVehicles) {
                        maxVehicles = laneData[laneKey].vehicles;
                        nextLane = i;
                    }
                }
            }
            
            switchToLane(nextLane, 45);
        }
    }, 1000);
}

// Handle logout
function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    const user = checkDashboardAuth();
    
    if (user) {
        displayUserInfo(user);
        
        // Setup logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', logout);
        }
    }
});
