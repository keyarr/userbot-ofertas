function timestamp() {
  return new Date().toISOString();
}

export function info(message) {
  console.log(`[${timestamp()}] [INFO] ${message}`);
}

export function warn(message) {
  console.warn(`[${timestamp()}] [WARN] ${message}`);
}

export function error(message) {
  console.error(`[${timestamp()}] [ERROR] ${message}`);
}
