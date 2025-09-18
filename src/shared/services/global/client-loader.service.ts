import { EventEmitter, Injectable } from '@angular/core';
import { BlockUI, NgBlockUI } from 'ng-block-ui';
import { Configuration } from '../../utilities/configuration';
import * as _ from 'underscore';
import { Subscription } from 'rxjs';

@Injectable({    
    providedIn: 'root'    
  })    
export class ClientLoaderService {

    invokeClientHeaderFunction = new EventEmitter();    
    subsVar: Subscription;    
      
    constructor() { }    
      
    onUpdateClientData() {    
      this.invokeClientHeaderFunction.emit();    
    }    
}