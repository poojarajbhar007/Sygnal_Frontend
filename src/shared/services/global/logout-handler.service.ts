import { Injectable, NgZone } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { SignalRService } from './signalr-service/signalr-service';
import { StorageHandlerService } from './storagehandler.service';



@Injectable()
export class LogoutHandlerService {

    broadCastChannel = new BroadcastChannel('authentication');

    constructor(private storageService: StorageHandlerService, private router: Router, private dialog: MatDialog, private zone: NgZone,
        private signalRService: SignalRService) {

    }

    logout(isForcedLogOut?: boolean) {

        if (this.dialog.openDialogs.length > 0) { this.dialog.closeAll(); }

        //Clear Local and Session Storage
        this.storageService.clearLocalStorage();
        this.storageService.clearSessionStorage();

        //closes SignalR web socket connection
        if (this.signalRService.hubConnection) {
            this.signalRService.hubConnection.stop();
        }

        if (isForcedLogOut) {
            this.zone.run(() => {
                this.router.navigate(['./auth/login', { isForcedLogOut: isForcedLogOut }]);
            });

        }
        else {
            this.zone.run(() => {
                this.router.navigate(['./auth/login', {}]);
            });

        }
        this.broadCastChannel.postMessage('logout');
    }

}