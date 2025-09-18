import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { StorageHandlerService } from '../global/storagehandler.service';
import { AuthTokenHandlerService } from '../global/authenciation-token-handler';
import { StorageUserDetailsHandlerService } from '../global/storageuserdetailshandler';

@Injectable()
export class AdminAuthGuard  {

    constructor(
        private storageHandlerService: StorageHandlerService, 
        public router: Router, 
        public authTokenHandlerService: AuthTokenHandlerService,
        private userDetailsService: StorageUserDetailsHandlerService) {

    }
    canActivate(
        next: ActivatedRouteSnapshot,
        state: RouterStateSnapshot
    ): Observable<boolean> | Promise<boolean> | boolean {

        //if token not found
        return this.checkValidity();
    }

    checkValidity() {

        //token not found
        if (this.storageHandlerService.getLocalStorage('id_token') == null) {
            this.router.navigate(['/auth/login']);
            return false;
        }

        //token expired
        if (this.authTokenHandlerService.isTokenExpired()) {
            this.router.navigate(['/auth/login']);
            return false;
        }

        //not a super admin
        if (!this.userDetailsService.isSuperAdmin()) {
            this.router.navigate(['/auth/login']);
            return false;
        }

        return true;

    }

}