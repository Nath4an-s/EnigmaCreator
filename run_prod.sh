docker build -t my-node-app-prod -f Dockerfile.prod .
docker run -p 80:80 my-node-app-prod
