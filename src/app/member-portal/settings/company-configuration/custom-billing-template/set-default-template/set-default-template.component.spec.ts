import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SetDefaultTemplateComponent } from './set-default-template.component';

describe('SetDefaultTemplateComponent', () => {
  let component: SetDefaultTemplateComponent;
  let fixture: ComponentFixture<SetDefaultTemplateComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [SetDefaultTemplateComponent]
    });
    fixture = TestBed.createComponent(SetDefaultTemplateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
