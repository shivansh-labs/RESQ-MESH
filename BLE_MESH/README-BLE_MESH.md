# RESQ-MESH React Native + Kotlin BLE Mesh

Technology	        Used for
React Native	    Builds the mobile app interface
TypeScript	        Adds safer, structured JavaScript code
Kotlin	            Connects the app to Android Bluetooth features
Android BLE	        Sends SOS messages between nearby phones
AsyncStorage	    Stores SOS messages when offline
Python	             Builds the backend server
FastAPI         	Provides the SOS web API
Uvicorn	            Runs the FastAPI server
REST/JSON	        Sends data between the app and server
Swagger/OpenAPI	    Documents and tests the API
Metro	            Bundles and serves the React Native app
Git/GitHub	        Stores and shares the project code

24-byte fixed packet:
0-1 Magic RM
2 Version
3 Type
4-7 SOS Message ID uint32
8-11 Source Node ID uint32
12-14 Latitude signed int24, degrees*10000
15-17 Longitude signed int24, degrees*10000
18-20 Timestamp uint24
21 TTL
22 Priority
23 Flags

TOTAL = 24 bytes.

The Message ID is the SOS identifier. Relays keep it unchanged; only TTL changes.
The pair (Source Node ID, Message ID) is the stronger identity. A 32-bit ID can collide,
so production should use a stronger identity mechanism if global uniqueness is required.

The advertisement is a discovery beacon. The exact 24-byte SOS payload is transported
over the RESQ-MESH GATT characteristic after connection.

Three-phone test:
A -> B -> C. A sends. B relays with TTL decremented. C receives.
Make A and C unable to directly communicate for a real hop test.

FastAPI:
cd server
python -m pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
