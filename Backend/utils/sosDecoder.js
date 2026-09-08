/**
 * 24-byte BLE SOS packet decoder — JS port of:
 * - Python: BLE_MESH/server/main.py decode_packet()
 * - Kotlin: ResqPacket.decode()
 *
 * Wire format (big-endian):
 *   0-1    Magic "RM"
 *   2      Version (1)
 *   3      Type (1 = SOS)
 *   4-7    Message ID          uint32
 *   8-11   Source Node ID      uint32
 *   12-14  Latitude            int24, degrees * 10000
 *   15-17  Longitude           int24, degrees * 10000
 *   18-20  Timestamp           uint24, epoch seconds
 *   21     TTL
 *   22     Priority
 *   23     Flags
 */

const { PACKET_SIZE, VERSION, TYPE_SOS } = require("../config/constants");

/**
 * Big-endian signed 24-bit integer, matching ResqPacket.kt and Python _i24().
 */
function int24Signed(b0, b1, b2) {
  const value = (b0 << 16) | (b1 << 8) | b2;
  return value & 0x800000 ? value - 0x1000000 : value;
}

/**
 * Decode a base64-encoded 24-byte SOS packet.
 * Throws on malformed input.
 *
 * @param {string} base64String
 * @returns {Object} Decoded packet fields
 */
function decodeSosPacket(base64String) {
  const buf = Buffer.from(base64String, "base64");

  if (buf.length !== PACKET_SIZE) {
    throw new Error(
      `Packet must be exactly ${PACKET_SIZE} bytes, got ${buf.length}`
    );
  }

  // Validate magic bytes "RM"
  if (buf[0] !== 0x52 || buf[1] !== 0x4d) {
    throw new Error("Invalid magic, expected 'RM'");
  }

  if (buf[2] !== VERSION) {
    throw new Error(`Unsupported version ${buf[2]}`);
  }

  if (buf[3] !== TYPE_SOS) {
    throw new Error(`Unsupported packet type ${buf[3]}`);
  }

  const messageId = buf.readUInt32BE(4);
  const sourceNodeId = buf.readUInt32BE(8);
  const lat = int24Signed(buf[12], buf[13], buf[14]) / 10000.0;
  const lon = int24Signed(buf[15], buf[16], buf[17]) / 10000.0;

  // uint24 timestamp — seconds since some epoch
  const timestamp = (buf[18] << 16) | (buf[19] << 8) | buf[20];

  const ttl = buf[21];
  const priority = buf[22];
  const flags = buf[23];

  return {
    messageId,
    sourceNodeId,
    lat,
    lon,
    timestamp,
    ttl,
    priority,
    flags,
  };
}

/**
 * Validate a base64 string as a valid SOS packet without full decode.
 * @param {string} base64String
 * @returns {{ valid: boolean, error?: string }}
 */
function validatePacket(base64String) {
  try {
    decodeSosPacket(base64String);
    return { valid: true };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

module.exports = { decodeSosPacket, validatePacket, int24Signed };
