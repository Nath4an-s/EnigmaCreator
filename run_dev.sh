docker build -t my-node-app-dev -f Dockerfile.dev .
docker run -p 5173:5173 my-node-app-dev
