#!/usr/bin/env bash
# A controlled loopback capture only. Run on an authorized Linux lab machine.
set -euo pipefail
umask 077
output="$(realpath -m "${1:?destination pcap required}")"
lab="$(mktemp -d)"
server=""
capture=""
cleanup() {
  if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; fi
  if [ -n "$capture" ]; then kill "$capture" 2>/dev/null || true; fi
  rm -rf -- "$lab"
}
trap cleanup EXIT
printf 'REMORA local lab\n' > "$lab/index.html"
python3 -m http.server 39001 --bind 127.0.0.1 --directory "$lab" >"$lab/server.log" 2>&1 &
server=$!
# The invoking account owns the capture. Only the packet reader needs sudo.
sudo timeout --signal=INT 8s tcpdump -i lo -y EN10MB -s 0 -U -w - 'host 127.0.0.1 and tcp port 39001' >"$output" 2>"$lab/capture.log" &
capture=$!
for i in $(seq 1 40); do
  if grep -q 'listening on' "$lab/capture.log"; then break; fi
  sleep 0.1
done
if ! grep -q 'listening on' "$lab/capture.log"; then cat "$lab/capture.log"; exit 1; fi
curl --noproxy '*' --fail --retry 3 --retry-connrefused --max-time 3 http://127.0.0.1:39001/ >/dev/null
status=0
wait "$capture" || status=$?
capture=""
cat "$lab/capture.log"
if [ "$status" -ne 0 ] && [ "$status" -ne 124 ]; then exit "$status"; fi
test -s "$output"
test -r "$output"
tshark -n -r - <"$output" -T fields -e frame.number -e tcp.flags
