#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${SCRIPT_DIR}"

REGISTRY="${REGISTRY:-andpra70}"
IMAGE_NAME="${IMAGE_NAME:-plotterfun-node-editor}"
TAG="${TAG:-latest}"
IMAGE_REF="${REGISTRY}/${IMAGE_NAME}:${TAG}"
DEPLOY_HOST="${DEPLOY_HOST:-server}"
REMOTE_FRONT_CONTROLLER="/home/andrea/podmans/front-controller"

docker build -t "${IMAGE_REF}" -f Dockerfile .
docker push "${IMAGE_REF}"

printf -v REMOTE_IMAGE_REF '%q' "${IMAGE_REF}"
ssh "${DEPLOY_HOST}" "cd '${REMOTE_FRONT_CONTROLLER}' && update-service ${REMOTE_IMAGE_REF}"

printf 'Built, pushed, and deployed %s on %s\n' "${IMAGE_REF}" "${DEPLOY_HOST}"
