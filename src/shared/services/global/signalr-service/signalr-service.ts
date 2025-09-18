import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { NEVER, Observable, Subject } from "rxjs";
import * as SignalR from '@microsoft/signalr';
import { SignalRConnection } from "./signalr-connection.model";
import { StorageUserDetailsHandlerService } from "../storageuserdetailshandler";
import { catchError, retry } from "rxjs/operators";
import { NotificationContent } from './notification-content.model';

@Injectable({
    providedIn: 'root'
})

export class SignalRService {

    public notificationData: Subject<NotificationContent> = new Subject();
    public hubConnection: SignalR.HubConnection;
    private readonly baseUrl: string;
    private userId: any;

    constructor(private http: HttpClient, private loggedInUserDetails: StorageUserDetailsHandlerService) {
        this.userId = this.loggedInUserDetails.getLoggedInUserUniqueUserId();
        this.baseUrl = this.loggedInUserDetails.getSignalRConnection();
    }

    //negotiation request
    private getSignalRConnection(): Observable<SignalRConnection> {
        return this.http.get<SignalRConnection>(`${this.baseUrl}negotiate`, this.getSignalRConnectionConfig())
            .pipe(
                retry(3),
                catchError(
                    this.handleError
                )
            );
    }

    handleError(error: Response) {
        return NEVER;
    }

    //gets header configurations
    private getSignalRConnectionConfig() {
        const config = {
            headers: { 'x-ms-signalr-userid': this.userId }
        };
        return config;
    }

    //signalR connection initiation
    public initiateSignalRConnection() {
        //sends negotiate request
        this.getSignalRConnection().subscribe(con => {

            const options = {
                accessTokenFactory: () => con.AccessToken
            };

            //opens hub connection
            this.hubConnection = new SignalR.HubConnectionBuilder()
                .withUrl(con.Url, options)
                .configureLogging(SignalR.LogLevel.Information)
                .build();

            this.startSignalRConnection();
            //this.hubConnection.serverTimeoutInMilliseconds = 1000 * 60 * 10;
            //listens on notifications
            this.hubConnection.on('notifications', data => {
                this.notificationData.next(data);
            });
        },
            error => () => {
                this.getSignalRConnection();
            });
    }

    private startSignalRConnection(): void {
        this.hubConnection.start()
            .catch(error => {
                console.log('Error while establishing connection, retrying...');
                setTimeout(function () {
                    this.startSignalRConnection();
                }, 5000);
            });
    }


}