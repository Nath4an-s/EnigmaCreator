# Use a more recent Node.js base image with Alpine
FROM node:18-alpine

# Create app directory
RUN mkdir -p /home/node/app/src && chown -R node:node /home/node/app

# Set the working directory
WORKDIR /home/node/app

# Copy package files and change ownership
COPY --chown=node:node package*.json ./

# Install dependencies as root to avoid permission issues
RUN npm install

# Ensure node_modules is writable by the node user
RUN chown -R node:node /home/node/app/node_modules

# Copy the rest of the application and change ownership
COPY --chown=node:node . .

# Change working directory to where your app is located
WORKDIR /home/node/app/src

# Expose the port the app runs on
EXPOSE 5173

# Switch to the node user to run the application
USER node

# Command to run your application using npm
CMD [ "npm", "run", "dev" ]
