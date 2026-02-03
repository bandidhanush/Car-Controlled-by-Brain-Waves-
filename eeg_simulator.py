import numpy as np
import scipy.signal as signal
import json
import time
import paho.mqtt.client as mqtt
from enum import Enum
import asyncio

class BrainState(Enum):
    ALPHA = "ALPHA"
    BETA = "BETA"

class EEGSimulator:
    def __init__(self, sampling_rate=256, buffer_size=512):
        self.sampling_rate = sampling_rate
        self.buffer_size = buffer_size
        self.current_state = BrainState.ALPHA
        self.state_start_time = time.time()
        self.min_state_duration = 5  # seconds
        self.max_state_duration = 20  # seconds
        self.next_transition_time = self._calculate_next_transition()
        
    def generate_eeg_signal(self, duration=1.0):
        """Generate realistic EEG signal based on current brain state"""
        t = np.linspace(0, duration, int(self.sampling_rate * duration))
        
        if self.current_state == BrainState.ALPHA:
            # Alpha waves: 8-13 Hz, prominent during relaxation
            main_freq = np.random.uniform(8, 13)
            main_amp = np.random.uniform(50, 100)
            signal_data = main_amp * np.sin(2 * np.pi * main_freq * t)
            
            # Add some noise and harmonics
            noise = np.random.normal(0, 10, len(t))
            harmonic = 0.3 * main_amp * np.sin(2 * np.pi * 2 * main_freq * t)
            signal_data += harmonic + noise
            
        else:  # BETA state
            # Beta waves: 14-30 Hz, during active thinking
            main_freq = np.random.uniform(14, 30)
            main_amp = np.random.uniform(30, 70)
            signal_data = main_amp * np.sin(2 * np.pi * main_freq * t)
            
            # Add more high-frequency components for Beta
            hf_component = 0.4 * main_amp * np.sin(2 * np.pi * np.random.uniform(30, 45) * t)
            noise = np.random.normal(0, 15, len(t))
            signal_data += hf_component + noise
        
        return signal_data.tolist()  # Convert to list for JSON serialization
    
    def calculate_band_powers(self, eeg_data):
        """Calculate power in different frequency bands"""
        # Convert list to numpy array for signal processing
        eeg_array = np.array(eeg_data)
        
        # Use shorter segment if data is too small
        nperseg = min(256, len(eeg_array))
        
        freqs, psd = signal.welch(eeg_array, self.sampling_rate, nperseg=nperseg)
        
        # Calculate power in each frequency band
        delta_power = np.mean(psd[(freqs >= 0.5) & (freqs < 4)]) if len(psd[(freqs >= 0.5) & (freqs < 4)]) > 0 else 0
        theta_power = np.mean(psd[(freqs >= 4) & (freqs < 8)]) if len(psd[(freqs >= 4) & (freqs < 8)]) > 0 else 0
        alpha_power = np.mean(psd[(freqs >= 8) & (freqs < 13)]) if len(psd[(freqs >= 8) & (freqs < 13)]) > 0 else 0
        beta_power = np.mean(psd[(freqs >= 13) & (freqs < 30)]) if len(psd[(freqs >= 13) & (freqs < 30)]) > 0 else 0
        
        return {
            "delta": float(delta_power),
            "theta": float(theta_power),
            "alpha": float(alpha_power),
            "beta": float(beta_power)
        }
    
    def _calculate_next_transition(self):
        duration = np.random.uniform(self.min_state_duration, self.max_state_duration)
        return time.time() + duration
    
    def update_state(self):
        """Check and update brain state based on timing"""
        if time.time() >= self.next_transition_time:
            # Switch state
            if self.current_state == BrainState.ALPHA:
                self.current_state = BrainState.BETA
            else:
                self.current_state = BrainState.ALPHA
            
            self.state_start_time = time.time()
            self.next_transition_time = self._calculate_next_transition()
            return True
        return False

class MQTTManager:
    def __init__(self, broker="broker.hivemq.com", port=1883):
        # Use MQTT v5 to fix deprecation warning
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
        self.broker = broker
        self.port = port
        self.topic_state = "/eeg/state"
        self.topic_raw = "/eeg/raw"
        self.topic_bands = "/eeg/bands"
        
    def connect(self):
        try:
            self.client.connect(self.broker, self.port, 60)
            print(f"Connected to MQTT broker at {self.broker}:{self.port}")
        except Exception as e:
            print(f"Failed to connect to MQTT broker: {e}")
        
    def publish_state(self, state):
        payload = {
            "timestamp": time.time(),
            "state": state.value,
            "color": "#3B82F6" if state == BrainState.ALPHA else "#EF4444"
        }
        self.client.publish(self.topic_state, json.dumps(payload))
        print(f"Published state: {state.value}")
        
    def publish_raw_data(self, eeg_data):
        payload = {
            "timestamp": time.time(),
            "eeg_data": eeg_data,
            "sampling_rate": 256
        }
        self.client.publish(self.topic_raw, json.dumps(payload))
        
    def publish_band_powers(self, band_powers):
        payload = {
            "timestamp": time.time(),
            "bands": band_powers
        }
        self.client.publish(self.topic_bands, json.dumps(payload))

async def main_simulation_loop():
    simulator = EEGSimulator()
    mqtt_manager = MQTTManager("broker.hivemq.com", 1883)
    mqtt_manager.connect()
    
    print("Starting EEG Simulation...")
    print("Press Ctrl+C to stop the simulation")
    
    # Start the MQTT client loop
    mqtt_manager.client.loop_start()
    
    try:
        iteration = 0
        while True:
            # Update brain state
            state_changed = simulator.update_state()
            
            # Generate EEG data
            eeg_data = simulator.generate_eeg_signal(1.0)  # 1 second of data
            
            # Calculate band powers every 5 iterations to reduce processing load
            if iteration % 5 == 0:
                try:
                    band_powers = simulator.calculate_band_powers(eeg_data)
                    mqtt_manager.publish_band_powers(band_powers)
                except Exception as e:
                    print(f"Error calculating band powers: {e}")
                    # Provide default band powers if calculation fails
                    if simulator.current_state == BrainState.ALPHA:
                        band_powers = {"delta": 10, "theta": 15, "alpha": 80, "beta": 20}
                    else:
                        band_powers = {"delta": 10, "theta": 15, "alpha": 25, "beta": 70}
                    mqtt_manager.publish_band_powers(band_powers)
            
            # Publish raw data
            mqtt_manager.publish_raw_data(eeg_data)
            
            if state_changed:
                mqtt_manager.publish_state(simulator.current_state)
                print(f"State changed to: {simulator.current_state.value}")
            
            iteration += 1
            await asyncio.sleep(0.1)  # 10 Hz update rate
            
    except KeyboardInterrupt:
        print("\nStopping EEG Simulation...")
        mqtt_manager.client.loop_stop()
        mqtt_manager.client.disconnect()

if __name__ == "__main__":
    asyncio.run(main_simulation_loop())