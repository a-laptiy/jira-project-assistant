# Reproducible Forge build/deploy environment.
#
# Forge apps run on Atlassian's hosted infrastructure (FaaS), not in a
# container at runtime. This image therefore packages the *toolchain*
# (Node + Forge CLI) so the app can be built, tunnelled and deployed
# reproducibly from any machine — satisfying the Docker requirement
# without pretending Forge runs inside the container.

FROM node:22-bookworm-slim

# Forge CLI needs git; Docker socket is mounted for `forge tunnel`.
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g @forge/cli@latest

WORKDIR /app

# Install backend + frontend deps first for better layer caching.
COPY package*.json ./
COPY static/frontend/package*.json ./static/frontend/
RUN npm install && npm --prefix static/frontend install

# Copy the rest of the source.
COPY . .

# Build the Custom UI bundle into static/frontend/dist.
RUN npm run build:frontend

# Credentials are provided at runtime via env (see docker-compose.yml).
# Default to an interactive shell so you can run forge commands.
CMD ["bash"]
