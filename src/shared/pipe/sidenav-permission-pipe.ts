import { PipeTransform, Pipe } from '@angular/core';
import { NgxPermissionsService } from 'ngx-permissions';

@Pipe({
    name: 'SideNavBarPermissionHandler',
    pure: true
})

export class SideNavBarPermissionHandlerPipe implements PipeTransform {

    constructor(private permissionsService: NgxPermissionsService) {

    }

    transform(permissionList: any[]): any {

        if (permissionList != null) {
            return this.checkPermissionExists(permissionList);

        }
        return true;
    }

    private checkPermissionExists(permissions: string[]) {

        let allPermissions = this.permissionsService.getPermissions();
        for (var i = 0; i < permissions.length; i++) {

            var a = allPermissions.hasOwnProperty(permissions[i]);
            if (allPermissions.hasOwnProperty(permissions[i])) {
                return true;
            }
        }
        return false
    }

}