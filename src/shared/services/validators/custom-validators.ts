import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import * as _ from 'underscore';

export class CustomValidators {
    static passwordMatchValidator(control: AbstractControl) {
        const password: string = control.get('password').value; // get password from our password form control
        const confirmPassword: string = control.get('confirmPassword').value; // get password from our confirmPassword form control
        // compare is the password math
        if (password !== confirmPassword) {
          // if they don't match, set an error in our confirmPassword form control
          control.get('confirmPassword').setErrors({ NoPassswordMatch: true });
        }
      }

    static autocompleteRequireValidator(control: AbstractControl) {
      const selection: any = control.value;
      if (typeof selection === 'string') {
          return { incorrect: true };
      }
      return null;
    }

    static invalidValueValidator(control: AbstractControl): ValidationErrors | null {
        if (control.value == 0) {
            return { invalidValue: true }
        }
        return null;
    }

    static disabledFieldValidator(control: AbstractControl): ValidationErrors {
        var addressControl = control.get('address');
        
        if (addressControl && (addressControl.value === '' || addressControl.value == undefined)) {
            return { invalidValue: true }
        }       
        return null;
    }

    static allowOneToTenValidator(control: AbstractControl): ValidationErrors  {
        var num = control.value;
        if ((num == 0 && num != '') || (num > 10) || (num < 0)) {
           return { invalidValue: true }
        }
        return null;
    }

    static dynamicRequiredValidator(isEnable: boolean): ValidatorFn {
        return (control: AbstractControl): { [key: string]: any } | null => {
          if (isEnable) {
            const requiredError = Validators.required(control);
            return requiredError;
          }    
          return null;
        };
    }
}
