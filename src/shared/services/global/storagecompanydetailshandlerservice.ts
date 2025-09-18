import { Injectable } from '@angular/core';
import { StorageHandlerService } from './storagehandler.service';
import { Integration} from "src/shared/constants/constant";

@Injectable()
export class StorageCompanyDetailsHandlerService {

    constructor(private storageService: StorageHandlerService) {
    }

    public isKpmgBcAllowed(): boolean {

        var isActive: boolean = false;
        const storedDataString: any = this.storageService.getLocalStorage('integrationData');
        const integrationData = storedDataString ? JSON.parse(storedDataString) : [];
        if (integrationData.length > 0) {
            isActive = integrationData.some(obj => obj.integrationName === Integration.KPMGBC && obj.integrationAllowed === true)
            ? true : false ;

          }
          return isActive;
    }
}