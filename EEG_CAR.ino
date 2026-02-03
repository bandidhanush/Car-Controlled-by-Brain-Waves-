#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>

// ==================== Mobile Hotspot Configuration ====================
const char* ssid = "dhanush";         // Your mobile hotspot name
const char* password = "12345678";    // Your mobile hotspot password

// ==================== MQTT Configuration ====================
const char* mqtt_broker = "broker.hivemq.com";
const int mqtt_port = 1883;
const char* topic_state = "/eeg/state";

// ==================== Motor Pin Configuration ====================
const int IN1 = 12;   // Motor A direction pin 1
const int IN2 = 14;   // Motor A direction pin 2  
const int IN3 = 27;   // Motor B direction pin 1
const int IN4 = 26;   // Motor B direction pin 2

// ==================== Global Variables ====================
WiFiClient espClient;
PubSubClient client(espClient);

bool isMoving = false;
unsigned long lastMessageTime = 0;
String currentState = "UNKNOWN";

// ==================== WiFi Setup ====================
void setup_wifi() {
  Serial.println();
  Serial.println("📶 Connecting to Mobile Hotspot: EEG_Car");
  
  WiFi.begin(ssid, password);
  
  Serial.print("🔄 Connecting to hotspot");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(1000);
    Serial.print(".");
    attempts++;
    
    if (attempts % 5 == 0) {
      Serial.println();
      Serial.println("💡 Make sure mobile hotspot is ON and 2.4GHz");
    }
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.println("✅ HOTSPOT CONNECTED SUCCESSFULLY!");
    Serial.println("📱 IP Address: " + WiFi.localIP().toString());
    Serial.println("📶 Signal Strength: " + String(WiFi.RSSI()) + " dBm");
  } else {
    Serial.println();
    Serial.println("❌ Hotspot connection FAILED!");
    Serial.println("🔍 Check:");
    Serial.println("   1. Hotspot is ON and visible");
    Serial.println("   2. Hotspot is 2.4GHz (not 5GHz)");
    Serial.println("   3. Password: 12345678");
    Serial.println("   4. Phone is not in battery saver mode");
  }
}

// ==================== Motor Control Functions ====================
void setup_motors() {
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
  
  // Initialize all motors to STOP
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
  
  Serial.println("✅ Motor pins initialized");
}

void move_forward() {
  Serial.println("🚗 COMMAND: Move Forward - BETA State");
  
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  
  isMoving = true;
  Serial.println("✅ BOTH MOTORS MOVING FORWARD");
}

void stop_car() {
  Serial.println("🛑 COMMAND: Stop Car - ALPHA State");
  
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
  
  isMoving = false;
  Serial.println("✅ BOTH MOTORS STOPPED");
}

// ==================== Motor Test Function ====================
void test_motors() {
  Serial.println("\n🔧 TESTING MOTORS...");
  delay(1000);
  
  Serial.println("Testing LEFT motor (2 seconds)");
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  delay(2000);
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);
  delay(1000);
  
  Serial.println("Testing RIGHT motor (2 seconds)");
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  delay(2000);
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
  
  Serial.println("✅ Motor test complete");
}

// ==================== MQTT Functions ====================
void callback(char* topic, byte* payload, unsigned int length) {
  Serial.print("📨 MQTT Message Received: ");
  Serial.print(topic);
  Serial.print(" | ");
  
  String message;
  for (int i = 0; i < length; i++) {
    message += (char)payload[i];
  }
  Serial.println(message);

  // Parse JSON
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, message);
  
  if (error) {
    Serial.println("❌ JSON Parse Error: " + String(error.c_str()));
    return;
  }

  const char* state = doc["state"];
  currentState = String(state);
  
  Serial.println("🧠 Brain State: " + currentState);

  // Control motors
  if (currentState == "BETA") {
    move_forward();
  } else if (currentState == "ALPHA") {
    stop_car();
  } else {
    Serial.println("❓ Unknown state: " + currentState);
    stop_car();
  }
  
  lastMessageTime = millis();
}

void reconnect() {
  Serial.print("🔗 Connecting to MQTT broker...");
  
  String clientId = "EEG-Car-" + String(random(0xffff), HEX);
  
  if (client.connect(clientId.c_str())) {
    Serial.println("✅ MQTT CONNECTED!");
    client.subscribe(topic_state);
    Serial.println("📡 Subscribed to: /eeg/state");
  } else {
    Serial.println("❌ MQTT Failed - Check phone's internet connection");
  }
}

// ==================== Setup and Loop ====================
void setup() {
  Serial.begin(115200);
  delay(2000);
  
  Serial.println("\n\n🧠 =========================================");
  Serial.println("🧠      EEG CAR CONTROL SYSTEM BOOTING     ");
  Serial.println("🧠 =========================================");
  Serial.println("📶 Hotspot: EEG_Car");
  Serial.println("🌐 MQTT: broker.hivemq.com");
  Serial.println("📡 Topic: /eeg/state");
  Serial.println("==========================================");
  
  setup_motors();
  test_motors();
  setup_wifi();
  
  if (WiFi.status() == WL_CONNECTED) {
    client.setServer(mqtt_broker, mqtt_port);
    client.setCallback(callback);
    reconnect();
  }
  
  Serial.println("\n✅ System Ready!");
  Serial.println("🎮 BETA = Move, ALPHA = Stop");
  Serial.println("==========================================\n");
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    if (!client.connected()) {
      reconnect();
    }
    client.loop();
  }
  
  // Safety timeout
  if (isMoving && (millis() - lastMessageTime > 30000)) {
    Serial.println("⏰ SAFETY TIMEOUT - Stopping car");
    stop_car();
  }
  
  delay(100);
}