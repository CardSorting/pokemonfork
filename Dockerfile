# syntax = docker/dockerfile:1

# Adjust NODE_VERSION as desired
ARG NODE_VERSION=23.5.0
FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="Next.js"

# Next.js app lives here
WORKDIR /app

# Set production environment
ENV NODE_ENV="production"


# Throw-away build stage to reduce size of final image
FROM base AS build

# Install packages needed to build node modules
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential node-gyp pkg-config python-is-python3 && \
    npm install -g tsx

# Install node modules
COPY package-lock.json package.json ./
RUN npm ci --include=dev

# Copy only necessary files for build (exclude large assets)
COPY src/ ./src/
COPY app/ ./app/
COPY public/ ./public/
COPY drizzle/ ./drizzle/
COPY scripts/createCardImgPathArray.js ./scripts/
COPY auth.ts ./
COPY middleware.ts ./
COPY next.config.js ./
COPY tailwind.config.ts ./
COPY tsconfig.json ./
COPY components.json ./
COPY next-sitemap.config.js ./
COPY docker-entrypoint.js ./

# Accept build args for Next.js public env vars
ARG NEXT_PUBLIC_PAYPAL_CLIENT_ID
ARG NEXT_PUBLIC_ADMIN_EMAIL
ARG NEXT_PUBLIC_ADMIN_USER_ID
ARG NEXTAUTH_URL

# Set env vars for build
ENV NEXT_PUBLIC_PAYPAL_CLIENT_ID=$NEXT_PUBLIC_PAYPAL_CLIENT_ID
ENV NEXT_PUBLIC_ADMIN_EMAIL=$NEXT_PUBLIC_ADMIN_EMAIL
ENV NEXT_PUBLIC_ADMIN_USER_ID=$NEXT_PUBLIC_ADMIN_USER_ID
ENV NEXTAUTH_URL=$NEXTAUTH_URL

# Build application with optimized settings
RUN npx next build --experimental-build-mode compile

# Remove development dependencies
RUN npm prune --omit=dev


# Final stage for app image
FROM base

# Install tsx globally for worker processes
RUN npm install -g tsx

# Copy built application
COPY --from=build /app /app

# Entrypoint sets up the container.
ENTRYPOINT [ "/app/docker-entrypoint.js" ]

# Start the server by default, this can be overwritten at runtime
EXPOSE 3000
CMD [ "npx", "next", "start" ]
