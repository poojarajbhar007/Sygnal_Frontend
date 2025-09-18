import { Injectable } from '@angular/core';
import { StorageHandlerService } from './storagehandler.service';
import jwt_decode from "jwt-decode";

@Injectable()
export class StorageUserDetailsHandlerService {
    defaultImage = "../../../../assets/images/default-user-profile.png"
    constructor(private storageService: StorageHandlerService) {

    }
    public getLoggedInUserID(): string {

        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            return decodedIdToken.id;
        }
    }

    public getLoggedInUserUniqueUserId(): string {

        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            return decodedIdToken.UniqueUserId;
        }
    }

    public getLoggedInUserName(): string {

        let userName: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                userName = decodedIdToken.userName;
            }
        }
        return userName;
    }

    public getLoggedInDisplayName(): string {

        var displayName: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            let decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                displayName = decodedIdToken.firstName + ' ' + decodedIdToken.lastName;
            }
        }
        return displayName;
    }

    public getLoggedInCompanyName(): string {

        var displayName: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            let decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                displayName = decodedIdToken.companyName;
            }
        }
        return displayName;
    }

    public isSuperAdmin(): boolean {

        var isSuperAdmin: boolean = false;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                isSuperAdmin = decodedIdToken.isSuperAdmin;
            }
        }
        return isSuperAdmin;
    }

    public getServerUrl(): string {

        var apiUrl: string = "";
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                apiUrl = decodedIdToken.apiUrl;
            }
        }
        return apiUrl;
    }

    public getLoggedInCompanyUniqueCode(): string {

        var companyUniqueId: string = "";
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                companyUniqueId = decodedIdToken.companyUniqueId;
            }
        }
        return companyUniqueId;
    }

    public getLoggedInClientId(): string {
        let userName: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                userName = decodedIdToken.clientId;
            }
        }
        return userName;
    }

    public getLoggedInEmployeeId(): string {
        let userName: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                userName = decodedIdToken.employeeId;
            }
        }
        return userName;
    }

    public getLoggedInAuthClientId(): string {
        let client: string;
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token !== null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken !== null) {
                client = decodedIdToken.client_id;
            }
        }
        return client;
    }

    public getSignalRConnection(): string {

        var signalRBaseUrl: string = "";
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                signalRBaseUrl = decodedIdToken.signalRBaseUrl;
            }
        }
        return signalRBaseUrl;
    }

    public getProfilePic(): string {

        var profilePicUrl: string = "";
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                profilePicUrl = decodedIdToken.profilePicUrl;
            }
        }

        return profilePicUrl && profilePicUrl != "" ? profilePicUrl : this.defaultImage;
    }

    public getPrefferredName(): string {

        var preferedName: string = "";
        const token: string = this.storageService.getLocalStorage('id_token');
        if (token != null) {
            const decodedIdToken = jwt_decode(token);
            if (decodedIdToken != null) {
                preferedName = decodedIdToken.preferedName;
            }
        }
        return preferedName;
    }

}