import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Subject } from 'rxjs';

@Injectable()
export class GlobalSharedService {

    private isFullScreen = new Subject<any>();
    private isClientEdited = new Subject<any>();
    private isEmployeeEdited = new Subject<any>();
    private isCompanyConfigurationChanged = new Subject<any>();
    private eventSubject = new Subject<any>();
    event$ = this.eventSubject.asObservable();

    private isClientTypeUpdated = new Subject<any>();
    
    /**
    * Constructor.
    */
    constructor() {
        this.initGlobalData(false);
        this.initClientEdited(false);
        this.initEmployeeEdited(false);
        this.initCompanyConfigurationChanged(false);
    }

    /** 
    * Set Global Variable
    */
    initGlobalData(value: boolean) {   
        this.isFullScreen.next({isFullScreen: value});
    }

    initClientEdited(value: boolean) {   
        this.isClientEdited.next({isClientEdited: value});
    }

    initEmployeeEdited(value: boolean) {   
        this.isEmployeeEdited.next({isEmployeeEdited: value});
    }

    initCompanyConfigurationChanged(value: boolean) {   
        this.isCompanyConfigurationChanged.next({isCompanyConfigurationChanged: value});
    }

    initClientTypeUpdated(value: boolean) {   
        this.isClientTypeUpdated.next({isClientTypeUpdated: value});
    }
    
    /** 
    * Set Global Variable
    */
    getGlobalData(): Observable<any> {
        return this.isFullScreen.asObservable();
    }

    getClientEdited(): Observable<any> {
        return this.isClientEdited.asObservable();
    }

    getEmployeeEdited(): Observable<any> {
        return this.isEmployeeEdited.asObservable();
    }

    getChangesOfCompanyConfiguration(): Observable<any> {
        return this.isCompanyConfigurationChanged.asObservable();
    }

    triggerScrollTopEvent(data: any) {
        this.eventSubject.next(data);
    }

    clientTypeUpdated(): Observable<any> {
        return this.isClientTypeUpdated.asObservable();
    }
}
