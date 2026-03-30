// export const BASE_URL = 'http://192.168.1.52:5000';

// export const BASE_URL = 'https://babycareplus-backend-git-791599993996.asia-south1.run.app';

// let env = 'prod';

let env = 'staging';



export const BASE_URL = env === 'staging' ? 'https://babycareplus-staging-791599993996.asia-south1.run.app' : 'https://babycareplus-backend-git-791599993996.asia-south1.run.app';
