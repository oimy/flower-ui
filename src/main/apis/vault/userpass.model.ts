export interface UserpassLogin {
    username: string;
    password: string;
}

export interface UserpassList {
    data: {
        keys: string[];
    };
}
