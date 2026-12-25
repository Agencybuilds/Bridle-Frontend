FROM node:22.12.0-bookworm-slim

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN npm install --global playwright@1.63.0 \
    && playwright install --with-deps chromium \
    && npm uninstall --global playwright \
    && chmod -R a+rX /ms-playwright \
    && rm -rf /var/lib/apt/lists/*
